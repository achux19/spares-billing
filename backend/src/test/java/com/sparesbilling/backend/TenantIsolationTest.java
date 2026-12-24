package com.sparesbilling.backend;

import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.junit.jupiter.api.MethodOrderer;
import org.junit.jupiter.api.Order;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.TestMethodOrder;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.test.context.SpringBootTest;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.Statement;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Two-shop isolation test. It starts the real application against a THROWAWAY database, creates two
 * shops through the Super Admin API, and then tries to read and change one shop's data as the other.
 *
 * It only runs when TEST_DB_URL is set and the database name ends in _test. It WIPES that database.
 *
 *   TEST_DB_URL=jdbc:postgresql://localhost:5432/spares_billing_test ./mvnw test -Dtest=TenantIsolationTest
 */
@EnabledIfEnvironmentVariable(named = "TEST_DB_URL", matches = ".*_test.*")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT, properties = {
        "server.port=18089",
        "app.public-site.enquiries-per-hour=50",
        "spring.datasource.url=${TEST_DB_URL}",
        "spring.datasource.username=${TEST_DB_USER:spares}",
        "spring.datasource.password=${TEST_DB_PASSWORD:spares_dev_pass}",
        "app.jwt.secret=" + TenantIsolationTest.SECRET,
        "app.initial-owner.username=owner1",
        "app.initial-owner.password=Passw0rd!1",
        "app.super-admin.username=super",
        "app.super-admin.password=SuperPass1",
        "app.public-site.allow-shop-header=true"
})
@TestMethodOrder(MethodOrderer.OrderAnnotation.class)
class TenantIsolationTest {

    static final String SECRET = "isolation-test-secret-key-0123456789-abcdefghijklmnop";
    private static final String BASE = "http://localhost:18089";
    private static final HttpClient HTTP = HttpClient.newHttpClient();

    // Wipe the throwaway database BEFORE Spring starts (Flyway then rebuilds it from V1..latest).
    static {
        String url = System.getenv("TEST_DB_URL");
        if (url != null && url.matches(".*/[A-Za-z0-9_]*_test(\\?.*)?$")) {
            String user = System.getenv().getOrDefault("TEST_DB_USER", "spares");
            String pass = System.getenv().getOrDefault("TEST_DB_PASSWORD", "spares_dev_pass");
            try (Connection c = DriverManager.getConnection(url, user, pass); Statement s = c.createStatement()) {
                s.execute("DROP SCHEMA public CASCADE");
                s.execute("CREATE SCHEMA public");
            } catch (Exception e) {
                throw new IllegalStateException("Could not reset the test database", e);
            }
        }
    }

    // state shared by the ordered tests
    static String superTok, owner1Tok, owner2Tok;
    static long shop2Id, p1, p2, c1, s1, inv1, owner1UserId;
    static String inv1No, inv2No;

    // ------------------------------------------------------------------ helpers

    record Resp(int status, String body) {}

    static Resp call(String method, String path, String token, String json) {
        try {
            HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(BASE + path))
                    .header("Content-Type", "application/json");
            if (token != null) b.header("Authorization", "Bearer " + token);
            b.method(method, json == null ? HttpRequest.BodyPublishers.noBody()
                    : HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8));
            HttpResponse<String> r = HTTP.send(b.build(), HttpResponse.BodyHandlers.ofString());
            return new Resp(r.statusCode(), r.body());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    /** A call with one extra header (the public website picks the shop from X-Shop-Code in tests). */
    static Resp callWith(String method, String path, String token, String json, String header, String value) {
        try {
            HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(BASE + path))
                    .header("Content-Type", "application/json");
            if (token != null) b.header("Authorization", "Bearer " + token);
            if (header != null) b.header(header, value);
            b.method(method, json == null ? HttpRequest.BodyPublishers.noBody()
                    : HttpRequest.BodyPublishers.ofString(json, StandardCharsets.UTF_8));
            HttpResponse<String> r = HTTP.send(b.build(), HttpResponse.BodyHandlers.ofString());
            return new Resp(r.statusCode(), r.body());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    static Resp pub(String path, String shopCode) {
        return callWith("GET", path, null, null, shopCode == null ? null : "X-Shop-Code", shopCode);
    }

    static String str(String body, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*\"([^\"]*)\"").matcher(body);
        return m.find() ? m.group(1) : null;
    }

    static long num(String body, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(\\d+)").matcher(body);
        assertTrue(m.find(), "no '" + key + "' in: " + body);
        return Long.parseLong(m.group(1));
    }

    static BigDecimal money(String body, String key) {
        Matcher m = Pattern.compile("\"" + key + "\"\\s*:\\s*(-?[0-9.]+)").matcher(body);
        assertTrue(m.find(), "no '" + key + "' in: " + body);
        return new BigDecimal(m.group(1));
    }

    static String login(String shop, String user, String pass) {
        Resp r = call("POST", "/api/auth/login", null,
                "{\"shopCode\":\"" + shop + "\",\"username\":\"" + user + "\",\"password\":\"" + pass + "\"}");
        assertEquals(200, r.status(), "login " + shop + "/" + user + " -> " + r.body());
        String t = str(r.body(), "token");
        assertNotNull(t);
        return t;
    }

    static void expect(int status, Resp r, String what) {
        assertEquals(status, r.status(), what + " -> " + r.status() + " " + r.body());
    }

    /** Refused: any 4xx. The one thing it must never be is a 2xx (data exposed) or 5xx (guard tripped). */
    static void refused(Resp r, String what) {
        assertTrue(r.status() >= 400 && r.status() < 500, what + " must be refused with 4xx but was " + r.status() + " " + r.body());
    }

    static final String PRODUCT_TMPL =
            "{\"partNumber\":\"%s\",\"name\":\"%s\",\"gstRate\":18,\"mrp\":%s,\"purchasePrice\":%s,\"sellingPrice\":%s,\"openingStock\":100}";

    // ------------------------------------------------------------------ setup

    @Test @Order(1)
    void setUpTwoShops() {
        superTok = login("", "super", "SuperPass1");
        owner1Tok = login("main", "owner1", "Passw0rd!1");

        Resp created = call("POST", "/api/admin/shops", superTok,
                "{\"code\":\"shop2\",\"name\":\"Second Shop\",\"stateCode\":\"33\",\"ownerUsername\":\"owner2\","
                        + "\"ownerFullName\":\"Owner Two\",\"ownerPassword\":\"Passw0rd!2\","
                        + "\"features\":[\"PURCHASES\",\"QUOTATIONS\",\"CREDIT_NOTES\",\"EWAY\",\"REPORTS\"]}");
        expect(201, created, "create shop2");
        shop2Id = num(created.body(), "id");
        owner2Tok = login("shop2", "owner2", "Passw0rd!2");
    }

    @Test @Order(2)
    void eachShopCreatesItsOwnData() {
        Resp r1 = call("POST", "/api/products", owner1Tok,
                String.format(PRODUCT_TMPL, "ISO-1", "Shop one oil", "1200", "700", "1000"));
        expect(201, r1, "shop1 product");
        p1 = num(r1.body(), "id");
        Resp r2 = call("POST", "/api/products", owner2Tok,
                String.format(PRODUCT_TMPL, "ISO-2", "Shop two oil", "250", "100", "200"));
        expect(201, r2, "shop2 product");
        p2 = num(r2.body(), "id");

        Resp c = call("POST", "/api/customers", owner1Tok, "{\"name\":\"Shop One Customer\"}");
        expect(201, c, "shop1 customer");
        c1 = num(c.body(), "id");
        Resp s = call("POST", "/api/suppliers", owner1Tok, "{\"name\":\"Shop One Supplier\"}");
        expect(201, s, "shop1 supplier");
        s1 = num(s.body(), "id");

        Resp i1 = call("POST", "/api/invoices", owner1Tok,
                "{\"items\":[{\"productId\":" + p1 + ",\"quantity\":3}]}");
        expect(201, i1, "shop1 invoice");
        inv1 = num(i1.body(), "id");
        inv1No = str(i1.body(), "invoiceNo");
        Resp i2 = call("POST", "/api/invoices", owner2Tok,
                "{\"items\":[{\"productId\":" + p2 + ",\"quantity\":1}]}");
        expect(201, i2, "shop2 invoice");
        inv2No = str(i2.body(), "invoiceNo");

        // numbering is per shop: both shops start at 00001
        assertTrue(inv1No.endsWith("/00001"), "shop1 first invoice number: " + inv1No);
        assertTrue(inv2No.endsWith("/00001"), "shop2 first invoice number: " + inv2No);
    }

    // ------------------------------------------------------------------ reading across shops

    @Test @Order(3)
    void otherShopCannotReadByIdOrList() {
        refused(call("GET", "/api/products/" + p1, owner2Tok, null), "GET product of other shop");
        refused(call("GET", "/api/customers/" + c1, owner2Tok, null), "GET customer of other shop");
        refused(call("GET", "/api/suppliers/" + s1, owner2Tok, null), "GET supplier of other shop");
        refused(call("GET", "/api/invoices/" + inv1, owner2Tok, null), "GET invoice of other shop");

        Resp products = call("GET", "/api/products?size=100&includeInactive=true", owner2Tok, null);
        expect(200, products, "list products");
        assertFalse(products.body().contains("ISO-1"), "shop2 product list leaks shop1: " + products.body());
        assertTrue(products.body().contains("ISO-2"));

        Resp customers = call("GET", "/api/customers?size=100&includeInactive=true", owner2Tok, null);
        assertFalse(customers.body().contains("Shop One Customer"), "customer list leaks: " + customers.body());
        Resp suppliers = call("GET", "/api/suppliers?size=100&includeInactive=true", owner2Tok, null);
        assertFalse(suppliers.body().contains("Shop One Supplier"), "supplier list leaks: " + suppliers.body());

        Resp invoices = call("GET", "/api/invoices?size=100", owner2Tok, null);
        expect(200, invoices, "list invoices");
        assertEquals(1L, num(invoices.body(), "totalElements"), "shop2 sees invoices of shop1: " + invoices.body());

        Resp moves = call("GET", "/api/products/" + p1 + "/stock-movements", owner2Tok, null);
        assertTrue(moves.status() >= 400 || moves.body().trim().equals("[]"),
                "stock movements of other shop's product leak: " + moves.status() + " " + moves.body());
    }

    @Test @Order(4)
    void otherShopCannotChangeOrUseData() {
        refused(call("PUT", "/api/products/" + p1, owner2Tok,
                String.format(PRODUCT_TMPL, "HACK", "Hacked", "1", "1", "1")), "PUT product of other shop");
        refused(call("PATCH", "/api/products/" + p1 + "/active?value=false", owner2Tok, null),
                "deactivate product of other shop");
        refused(call("PUT", "/api/customers/" + c1, owner2Tok, "{\"name\":\"Hacked\"}"), "PUT customer of other shop");
        refused(call("POST", "/api/invoices/" + inv1 + "/cancel", owner2Tok, "{\"reason\":\"hack\"}"),
                "cancel invoice of other shop");
        refused(call("POST", "/api/invoices", owner2Tok,
                "{\"items\":[{\"productId\":" + p1 + ",\"quantity\":1}]}"), "sell a product of the other shop");
        refused(call("POST", "/api/payments", owner2Tok,
                "{\"customerId\":" + c1 + ",\"amount\":1,\"method\":\"CASH\"}"), "payment for customer of other shop");

        // shop1's data is untouched
        Resp p = call("GET", "/api/products/" + p1, owner1Tok, null);
        expect(200, p, "shop1 product still readable");
        assertEquals("Shop one oil", str(p.body(), "name"));
        Resp i = call("GET", "/api/invoices/" + inv1, owner1Tok, null);
        assertEquals("ACTIVE", str(i.body(), "status"));
    }

    @Test @Order(5)
    void reportsOnlyCountOwnShop() {
        Resp d1 = call("GET", "/api/reports/dashboard", owner1Tok, null);
        Resp d2 = call("GET", "/api/reports/dashboard", owner2Tok, null);
        expect(200, d1, "dashboard 1");
        expect(200, d2, "dashboard 2");
        assertEquals(0, money(d1.body(), "salesTotal").compareTo(new BigDecimal("3000")), "shop1 sales: " + d1.body());
        assertEquals(0, money(d2.body(), "salesTotal").compareTo(new BigDecimal("200")), "shop2 sales leak: " + d2.body());
        assertEquals(1L, num(d2.body(), "invoiceCount"), "shop2 invoice count: " + d2.body());

        for (String path : new String[]{"/api/reports/sales", "/api/reports/gst", "/api/reports/stock",
                "/api/reports/top-products", "/api/reports/profit"}) {
            Resp r = call("GET", path, owner2Tok, null);
            expect(200, r, "report " + path);
            assertFalse(r.body().contains("ISO-1") || r.body().contains("Shop one"),
                    "report " + path + " leaks shop1: " + r.body());
        }
        Resp stock2 = call("GET", "/api/reports/stock", owner2Tok, null);
        Resp stock1 = call("GET", "/api/reports/stock", owner1Tok, null);
        assertFalse(stock1.body().equals(stock2.body()), "both shops report identical stock");
    }

    // ------------------------------------------------------------------ users and login

    @Test @Order(6)
    void usersAreSeparatePerShop() {
        Resp list2 = call("GET", "/api/users", owner2Tok, null);
        expect(200, list2, "users of shop2");
        assertTrue(list2.body().contains("\"owner2\""));
        assertFalse(list2.body().contains("\"owner1\""), "shop2 sees shop1 users: " + list2.body());

        Resp list1 = call("GET", "/api/users", owner1Tok, null);
        Matcher m = Pattern.compile("\"id\"\\s*:\\s*(\\d+)\\s*,\\s*\"username\"\\s*:\\s*\"owner1\"").matcher(list1.body());
        assertTrue(m.find(), "owner1 id not found in " + list1.body());
        owner1UserId = Long.parseLong(m.group(1));

        refused(call("PUT", "/api/users/" + owner1UserId, owner2Tok,
                "{\"fullName\":\"x\",\"role\":\"OWNER\",\"active\":false}"), "edit user of other shop");
        refused(call("POST", "/api/users/" + owner1UserId + "/reset-password", owner2Tok,
                "{\"newPassword\":\"HackedPass1\"}"), "reset password of other shop's user");

        // the same username may exist in two shops
        expect(201, call("POST", "/api/users", owner2Tok,
                "{\"username\":\"owner1\",\"password\":\"Passw0rd!3\",\"fullName\":\"Same Name\",\"role\":\"STAFF\"}"),
                "same username in shop2");
        login("shop2", "owner1", "Passw0rd!3");
        login("main", "owner1", "Passw0rd!1");          // shop1's owner1 is unchanged

        // a shop owner can never create a platform admin
        refused(call("POST", "/api/users", owner2Tok,
                "{\"username\":\"evil\",\"password\":\"Passw0rd!4\",\"fullName\":\"Evil\",\"role\":\"SUPER_ADMIN\"}"),
                "owner creating SUPER_ADMIN");
    }

    @Test @Order(7)
    void loginDoesNotRevealWhatWasWrong() {
        Resp wrongShop = call("POST", "/api/auth/login", null,
                "{\"shopCode\":\"nope\",\"username\":\"owner1\",\"password\":\"Passw0rd!1\"}");
        Resp wrongPass = call("POST", "/api/auth/login", null,
                "{\"shopCode\":\"main\",\"username\":\"owner1\",\"password\":\"bad-password\"}");
        Resp wrongUser = call("POST", "/api/auth/login", null,
                "{\"shopCode\":\"main\",\"username\":\"nobody\",\"password\":\"Passw0rd!1\"}");
        Resp crossShop = call("POST", "/api/auth/login", null,   // owner2 exists only in shop2
                "{\"shopCode\":\"main\",\"username\":\"owner2\",\"password\":\"Passw0rd!2\"}");
        for (Resp r : new Resp[]{wrongShop, wrongPass, wrongUser, crossShop}) assertEquals(401, r.status(), r.body());
        assertEquals(wrongShop.body(), wrongPass.body());
        assertEquals(wrongShop.body(), wrongUser.body());
        // a shop user cannot use the platform login either
        assertEquals(401, call("POST", "/api/auth/login", null,
                "{\"shopCode\":\"\",\"username\":\"owner1\",\"password\":\"Passw0rd!1\"}").status());
    }

    // ------------------------------------------------------------------ platform admin boundaries

    @Test @Order(8)
    void superAdminSeesCountsOnly() {
        Resp shops = call("GET", "/api/admin/shops", superTok, null);
        expect(200, shops, "admin shop list");
        assertTrue(shops.body().contains("shop2") && shops.body().contains("main"));
        assertFalse(shops.body().contains("ISO-1"), "admin list shows product data");

        Resp products = call("GET", "/api/products?size=100", superTok, null);
        assertTrue(products.status() >= 400 || !products.body().contains("ISO-"),
                "super admin can read shop products: " + products.body());
        refused(call("GET", "/api/users", superTok, null), "super admin reading shop users");
        refused(call("GET", "/api/reports/dashboard", superTok, null), "super admin reading reports");

        refused(call("GET", "/api/admin/shops", owner1Tok, null), "shop owner calling admin API");
        refused(call("POST", "/api/admin/shops/" + shop2Id + "/suspend", owner1Tok, null), "shop owner suspending a shop");
        expect(401, call("GET", "/api/admin/shops", null, null), "admin API without login");
        expect(401, call("GET", "/api/products", null, null), "products without login");
        expect(200, call("GET", "/api/branding", null, null), "public branding");
    }

    @Test @Order(9)
    void forgedTokensAreRejected() {
        expect(401, call("GET", "/api/products", "abc.def.ghi", null), "garbage token");

        // signed with the real secret, but in the old format (no user id)
        var key = Keys.hmacShaKeyFor(SECRET.getBytes(StandardCharsets.UTF_8));
        String oldFormat = Jwts.builder().subject("owner1").claim("role", "OWNER").signWith(key).compact();
        expect(401, call("GET", "/api/products", oldFormat, null), "old-format token");

        // shop1's user id with shop2's id: token and database disagree
        String mixed = Jwts.builder().subject("owner1").claim("uid", owner1UserId).claim("sid", shop2Id)
                .claim("role", "OWNER").signWith(key).compact();
        expect(401, call("GET", "/api/products", mixed, null), "token naming the wrong shop");

        // a shop user claiming to be a platform admin (no shop) must not pass either
        String noShop = Jwts.builder().subject("owner1").claim("uid", owner1UserId)
                .claim("role", "SUPER_ADMIN").signWith(key).compact();
        expect(401, call("GET", "/api/admin/shops", noShop, null), "shop user token without shop");
    }

    // ------------------------------------------------------------------ modules and suspension

    @Test @Order(10)
    void modulesCanBeSwitchedOffPerShop() {
        expect(200, call("GET", "/api/quotations", owner2Tok, null), "quotations on");
        expect(200, call("PUT", "/api/admin/shops/" + shop2Id + "/features", superTok,
                "{\"features\":[\"PURCHASES\",\"CREDIT_NOTES\",\"EWAY\",\"REPORTS\"]}"), "switch quotations off");

        expect(403, call("GET", "/api/quotations", owner2Tok, null), "quotations off for shop2");
        expect(200, call("GET", "/api/quotations", owner1Tok, null), "quotations still on for shop1");
        Resp f = call("GET", "/api/features", owner2Tok, null);
        assertFalse(f.body().contains("QUOTATIONS"), f.body());
        expect(200, call("GET", "/api/reports/dashboard", owner2Tok, null), "dashboard stays");

        expect(200, call("PUT", "/api/admin/shops/" + shop2Id + "/features", superTok,
                "{\"features\":[\"PURCHASES\",\"QUOTATIONS\",\"CREDIT_NOTES\",\"EWAY\",\"REPORTS\"]}"), "switch back on");
        expect(200, call("GET", "/api/quotations", owner2Tok, null), "quotations on again");
    }

    @Test @Order(11)
    void suspendedShopIsLockedOutAtOnce() {
        expect(200, call("POST", "/api/admin/shops/" + shop2Id + "/suspend", superTok, null), "suspend");
        expect(401, call("GET", "/api/products", owner2Tok, null), "existing token after suspend");
        expect(403, call("POST", "/api/auth/login", null,
                "{\"shopCode\":\"shop2\",\"username\":\"owner2\",\"password\":\"Passw0rd!2\"}"), "login to suspended shop");
        expect(200, call("GET", "/api/products", owner1Tok, null), "other shop unaffected");

        expect(200, call("POST", "/api/admin/shops/" + shop2Id + "/activate", superTok, null), "activate");
        login("shop2", "owner2", "Passw0rd!2");
    }

    @Test @Order(12)
    void secondInvoiceNumbersStayPerShop() {
        Resp a = call("POST", "/api/invoices", owner1Tok, "{\"items\":[{\"productId\":" + p1 + ",\"quantity\":1}]}");
        expect(201, a, "shop1 second invoice");
        assertTrue(str(a.body(), "invoiceNo").endsWith("/00002"), str(a.body(), "invoiceNo"));
        Resp b = call("POST", "/api/invoices", owner2Tok, "{\"items\":[{\"productId\":" + p2 + ",\"quantity\":1}]}");
        expect(201, b, "shop2 second invoice");
        assertTrue(str(b.body(), "invoiceNo").endsWith("/00002"), str(b.body(), "invoiceNo"));
    }

    // ------------------------------------------------------------------ 1.1.0 additions

    @Test @Order(13)
    void enquiriesAreNumberedAndIsolatedPerShop() {
        String body1 = "{\"supplierName\":\"Walk-in Supplier\",\"items\":["
                + "{\"productId\":" + p1 + ",\"partNumber\":\"ISO-1\",\"description\":\"Shop one oil\",\"quantity\":5,\"unit\":\"LTR\"},"
                + "{\"description\":\"Custom part\",\"quantity\":2}]}";
        Resp e1 = call("POST", "/api/enquiries", owner1Tok, body1);
        expect(201, e1, "shop1 enquiry");
        long enq1 = num(e1.body(), "id");
        assertTrue(str(e1.body(), "enquiryNo").endsWith("/00001"), e1.body());

        Resp e2 = call("POST", "/api/enquiries", owner2Tok,
                "{\"items\":[{\"description\":\"Shop two part\",\"quantity\":1}]}");
        expect(201, e2, "shop2 enquiry");
        assertTrue(str(e2.body(), "enquiryNo").endsWith("/00001"), "numbering per shop: " + e2.body());
        long enq2 = num(e2.body(), "id");

        // the other shop can neither read, change nor delete it
        refused(call("GET", "/api/enquiries/" + enq1, owner2Tok, null), "read other shop's enquiry");
        refused(call("PUT", "/api/enquiries/" + enq1, owner2Tok, body1), "edit other shop's enquiry");
        refused(call("DELETE", "/api/enquiries/" + enq1, owner2Tok, null), "delete other shop's enquiry");
        assertFalse(call("GET", "/api/enquiries", owner2Tok, null).body().contains("Walk-in Supplier"), "list leaks");
        // a shop cannot attach another shop's supplier
        refused(call("POST", "/api/enquiries", owner2Tok,
                "{\"supplierId\":" + s1 + ",\"items\":[{\"description\":\"x\",\"quantity\":1}]}"), "foreign supplier");

        // edit keeps the number and the order of lines
        Resp upd = call("PUT", "/api/enquiries/" + enq1, owner1Tok,
                "{\"items\":[{\"description\":\"Second first\",\"quantity\":1},{\"description\":\"First second\",\"quantity\":3}]}");
        expect(200, upd, "edit enquiry");
        assertTrue(upd.body().indexOf("Second first") < upd.body().indexOf("First second"), upd.body());
        assertTrue(str(upd.body(), "enquiryNo").endsWith("/00001"), upd.body());
        expect(204, call("DELETE", "/api/enquiries/" + enq2, owner2Tok, null), "delete own enquiry");
    }

    @Test @Order(14)
    void unitsListPriceAndPartCheck() {
        // litre product, 3-decimal list price
        Resp r = call("POST", "/api/products", owner1Tok,
                "{\"partNumber\":\"OIL-5W30\",\"name\":\"Engine oil 1L\",\"gstRate\":18,\"mrp\":500,"
                        + "\"purchasePrice\":300,\"sellingPrice\":450,\"listPrice\":123.456,\"unit\":\"LTR\"}");
        expect(201, r, "litre product");
        assertEquals("LTR", str(r.body(), "unit"));
        assertEquals(0, money(r.body(), "listPrice").compareTo(new BigDecimal("123.456")), r.body());
        long oil = num(r.body(), "id");
        refused(call("POST", "/api/products", owner1Tok,
                "{\"partNumber\":\"BAD-U\",\"name\":\"x\",\"gstRate\":18,\"mrp\":5,\"purchasePrice\":1,"
                        + "\"sellingPrice\":2,\"unit\":\"KGS\"}"), "unknown unit");
        refused(call("POST", "/api/products", owner1Tok,
                "{\"partNumber\":\"BAD-L\",\"name\":\"x\",\"gstRate\":18,\"mrp\":5,\"purchasePrice\":1,"
                        + "\"sellingPrice\":2,\"listPrice\":1.2345}"), "4 decimals");

        // the bill keeps the product's unit and the order the cashier entered
        Resp inv = call("POST", "/api/invoices", owner1Tok,
                "{\"items\":[{\"productId\":" + oil + ",\"quantity\":2},{\"productId\":" + p1 + ",\"quantity\":1}]}");
        expect(201, inv, "bill with litre line");
        long invId = num(inv.body(), "id");
        Resp back = call("GET", "/api/invoices/" + invId, owner1Tok, null);
        assertTrue(back.body().indexOf("Engine oil") < back.body().indexOf("Shop one oil"), "line order: " + back.body());
        assertTrue(back.body().contains("\"unit\":\"LTR\""), back.body());

        // duplicate part check
        Resp dup = call("GET", "/api/products/check-part?partNumber=iso-1", owner1Tok, null);
        expect(200, dup, "check-part");
        assertTrue(dup.body().contains("\"duplicate\":true"), dup.body());
        assertTrue(call("GET", "/api/products/check-part?partNumber=iso-1&excludeId=" + p1, owner1Tok, null)
                .body().contains("\"duplicate\":false"), "editing itself is not a duplicate");
        assertTrue(call("GET", "/api/products/check-part?partNumber=NEW-777", owner1Tok, null)
                .body().contains("\"duplicate\":false"), "new number");
        // part numbers of another shop do not count
        assertTrue(call("GET", "/api/products/check-part?partNumber=ISO-1", owner2Tok, null)
                .body().contains("\"duplicate\":false"), "other shop's part must not count");
    }

    // ------------------------------------------------------------------ 1.3.0 customer website

    @Test @Order(15)
    void publicWebsiteIsPerShopAndShowsOnlySafeFields() {
        String all6 = "\"PURCHASES\",\"QUOTATIONS\",\"CREDIT_NOTES\",\"EWAY\",\"REPORTS\"";

        // module off -> the site does not exist, even though the shop is real
        expect(404, pub("/api/public/site", "shop2"), "site before the module is on");
        expect(404, pub("/api/public/site", "nosuchshop"), "unknown shop");
        expect(404, pub("/api/public/site", null), "no shop in the address");
        refused(call("PUT", "/api/website-settings", owner2Tok,
                "{\"enabled\":true,\"showPrice\":true,\"theme\":\"YELLOW\"}"), "settings need the module");

        // Super Admin turns the module on for shop2 only
        expect(200, call("PUT", "/api/admin/shops/" + shop2Id + "/features", superTok,
                "{\"features\":[" + all6 + ",\"WEBSITE\"]}"), "enable website for shop2");
        expect(404, pub("/api/public/site", "shop2"), "module on but owner has not enabled it yet");

        // owner configures it
        refused(call("PUT", "/api/website-settings", owner2Tok,
                "{\"enabled\":true,\"showPrice\":true,\"whatsapp\":\"abc\"}"), "bad whatsapp number");
        expect(200, call("PUT", "/api/website-settings", owner2Tok,
                "{\"enabled\":true,\"showPrice\":true,\"whatsapp\":\"919876543210\",\"phone\":\"9876543210\","
                        + "\"theme\":\"WHITE_YELLOW\",\"tagline\":\"Genuine JCB parts\"}"), "owner saves settings");
        // a shop without the module cannot touch settings
        refused(call("PUT", "/api/website-settings", owner1Tok,
                "{\"enabled\":true,\"showPrice\":true}"), "shop1 has no website module");

        // a hidden part and a visible one in shop2
        Resp hidden = call("POST", "/api/products", owner2Tok,
                "{\"partNumber\":\"HID-2\",\"name\":\"Hidden part\",\"gstRate\":18,\"mrp\":50,"
                        + "\"purchasePrice\":20,\"sellingPrice\":40,\"openingStock\":5,\"showOnWebsite\":false}");
        expect(201, hidden, "hidden product");
        assertTrue(hidden.body().contains("\"showOnWebsite\":false"), hidden.body());
        long hiddenId = num(hidden.body(), "id");

        Resp site = pub("/api/public/site", "shop2");
        expect(200, site, "public site");
        assertTrue(site.body().contains("Second Shop"), site.body());
        assertTrue(site.body().contains("919876543210"), site.body());

        Resp list = pub("/api/public/products", "shop2");
        expect(200, list, "public products");
        String body = list.body();
        assertTrue(body.contains("ISO-2"), "visible part listed: " + body);
        assertFalse(body.contains("HID-2"), "hidden part must not be listed: " + body);
        assertFalse(body.contains("ISO-1") || body.contains("Shop one oil"), "another shop's part leaked: " + body);
        assertTrue(body.contains("\"inStock\":true"), body);
        assertFalse(body.contains("\"price\":null"), "price should show: " + body);
        for (String secret : new String[]{"purchasePrice", "listPrice", "costPrice", "rackLocation", "stockQty",
                "minStock", "supplier", "mrp", "shopId", "shop_id", "openingStock"}) {
            assertFalse(body.contains(secret), "private field '" + secret + "' leaked: " + body);
        }

        // single part: own visible part yes; hidden part and other shop's part no
        expect(200, pub("/api/public/products/" + p2, "shop2"), "own visible part");
        expect(404, pub("/api/public/products/" + hiddenId, "shop2"), "hidden part by id");
        expect(404, pub("/api/public/products/" + p1, "shop2"), "other shop's part by id");

        // search and filters
        assertTrue(pub("/api/public/products?q=iso-2", "shop2").body().contains("ISO-2"), "search");
        assertFalse(pub("/api/public/products?q=zzzznothing", "shop2").body().contains("ISO-2"), "search miss");
        expect(200, pub("/api/public/categories", "shop2"), "categories");
        expect(200, pub("/api/public/brands", "shop2"), "brands");

        // "ask for price": the price disappears
        expect(200, call("PUT", "/api/website-settings", owner2Tok,
                "{\"enabled\":true,\"showPrice\":false,\"theme\":\"BLACK_YELLOW\"}"), "hide prices");
        assertTrue(pub("/api/public/products", "shop2").body().contains("\"price\":null"), "price hidden");
        assertTrue(pub("/api/public/site", "shop2").body().contains("\"showPrice\":false"), "showPrice flag");

        // a logged-in user of ANOTHER shop cannot steer the public site to their own data
        Resp spoof = callWith("GET", "/api/public/products", owner1Tok, null, "X-Shop-Code", "shop2");
        expect(200, spoof, "token of shop1 on shop2's public site");
        assertFalse(spoof.body().contains("ISO-1") || spoof.body().contains("Shop one oil"), "shop1 data via spoof: " + spoof.body());

        // read-only, and the public door opens nothing else
        expect(405, callWith("POST", "/api/public/products", null, "{}", "X-Shop-Code", "shop2"), "no writes");
        expect(405, callWith("DELETE", "/api/public/products/" + p2, null, null, "X-Shop-Code", "shop2"), "no deletes");
        expect(401, callWith("GET", "/api/products", null, null, "X-Shop-Code", "shop2"), "private API stays private");

        // owner switches the whole site off -> gone
        expect(200, call("PUT", "/api/website-settings", owner2Tok,
                "{\"enabled\":false,\"showPrice\":false}"), "site off");
        expect(404, pub("/api/public/site", "shop2"), "site off by owner");
        expect(404, pub("/api/public/products", "shop2"), "products off by owner");
    }

    @Test @Order(16)
    void superAdminCanOverrideWebsiteSettings() {
        // the owner is not allowed to use the admin door
        refused(call("GET", "/api/admin/shops/" + shop2Id + "/website", owner2Tok, null), "owner on admin API");

        Resp before = call("GET", "/api/admin/shops/" + shop2Id + "/website", superTok, null);
        expect(200, before, "admin reads settings");
        assertTrue(before.body().contains("shop2.achux.in") || before.body().contains("\"siteUrl\":\"https://shop2."), before.body());

        refused(call("PUT", "/api/admin/shops/" + shop2Id + "/website", superTok,
                "{\"enabled\":true,\"showPrice\":true,\"theme\":\"PURPLE\"}"), "unknown theme");
        refused(call("PUT", "/api/admin/shops/" + shop2Id + "/website", superTok,
                "{\"enabled\":true,\"showPrice\":true,\"accentColor\":\"red\"}"), "bad colour");

        // the owner had switched the site off; Super Admin switches it back on and picks a theme
        Resp saved = call("PUT", "/api/admin/shops/" + shop2Id + "/website", superTok,
                "{\"enabled\":true,\"showPrice\":true,\"theme\":\"YELLOW\",\"accentColor\":\"#F5B700\","
                        + "\"whatsapp\":\"919876543210\",\"tagline\":\"Set by admin\"}");
        expect(200, saved, "admin saves settings");
        assertTrue(saved.body().contains("\"theme\":\"YELLOW\"") && saved.body().contains("Set by admin"), saved.body());

        Resp site = pub("/api/public/site", "shop2");
        expect(200, site, "site is on again");
        assertTrue(site.body().contains("\"theme\":\"YELLOW\"") && site.body().contains("#F5B700"), site.body());

        // the owner sees the same values, and they cannot reach another shop's settings
        Resp own = call("GET", "/api/website-settings", owner2Tok, null);
        expect(200, own, "owner reads settings");
        assertTrue(own.body().contains("Set by admin"), own.body());
        assertFalse(call("GET", "/api/website-settings", owner1Tok, null).body().contains("Set by admin"), "shop1 sees shop2 settings");

        // no logo uploaded for shop2 -> 404, not another shop's logo
        expect(404, pub("/api/public/logo", "shop2"), "no logo");
    }

    // ------------------------------------------------------------------ photos

    static Resp upload(String path, String token, String fileName, byte[] bytes) {
        try {
            String boundary = "----b" + System.nanoTime();
            java.io.ByteArrayOutputStream bos = new java.io.ByteArrayOutputStream();
            bos.write(("--" + boundary + "\r\nContent-Disposition: form-data; name=\"file\"; filename=\"" + fileName
                    + "\"\r\nContent-Type: application/octet-stream\r\n\r\n").getBytes(StandardCharsets.UTF_8));
            bos.write(bytes);
            bos.write(("\r\n--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
            HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(BASE + path))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .POST(HttpRequest.BodyPublishers.ofByteArray(bos.toByteArray()));
            if (token != null) b.header("Authorization", "Bearer " + token);
            HttpResponse<String> r = HTTP.send(b.build(), HttpResponse.BodyHandlers.ofString());
            return new Resp(r.statusCode(), r.body());
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    static HttpResponse<byte[]> pubBytes(String path, String shopCode) throws Exception {
        HttpRequest.Builder b = HttpRequest.newBuilder(URI.create(BASE + path));
        if (shopCode != null) b.header("X-Shop-Code", shopCode);
        return HTTP.send(b.GET().build(), HttpResponse.BodyHandlers.ofByteArray());
    }

    static byte[] samplePng(int w, int h) throws Exception {
        java.awt.image.BufferedImage img = new java.awt.image.BufferedImage(w, h, java.awt.image.BufferedImage.TYPE_INT_ARGB);
        java.util.Random rnd = new java.util.Random(7);
        for (int y = 0; y < h; y += 8) for (int x = 0; x < w; x += 8) {
            int c = 0xFF000000 | rnd.nextInt(0xFFFFFF);
            for (int dy = 0; dy < 8 && y + dy < h; dy++) for (int dx = 0; dx < 8 && x + dx < w; dx++) img.setRGB(x + dx, y + dy, c);
        }
        java.io.ByteArrayOutputStream o = new java.io.ByteArrayOutputStream();
        javax.imageio.ImageIO.write(img, "png", o);
        return o.toByteArray();
    }

    @Test @Order(17)
    void partPhotosAreCompressedAndPerShop() throws Exception {
        byte[] big = samplePng(3000, 2000);

        // a shop without the module cannot upload
        refused(upload("/api/product-images?productId=" + p1, owner1Tok, "a.png", big), "shop1 has no website module");
        // nobody can attach a photo to another shop's part
        assertTrue(upload("/api/product-images?productId=" + p1, owner2Tok, "a.png", big).status() >= 400, "other shop's part");
        // not a picture
        expect(400, upload("/api/product-images?productId=" + p2, owner2Tok, "a.png", "not an image".getBytes()), "text is not a photo");

        Resp ok = upload("/api/product-images?productId=" + p2, owner2Tok, "a.png", big);
        expect(201, ok, "upload photo");
        Resp info = call("GET", "/api/product-images?productId=" + p2, owner2Tok, null);
        expect(200, info, "list photos");
        long imgId = num(info.body(), "id");
        assertTrue(info.body().contains("\"main\":true"), info.body());

        // public site shows it, compressed: JPEG, max 1200 px, far smaller than the original
        Resp listed = pub("/api/public/products", "shop2");
        assertTrue(listed.body().contains("\"imageIds\":[" + imgId), "listed with photo: " + listed.body());
        HttpResponse<byte[]> full = pubBytes("/api/public/images/" + imgId, "shop2");
        assertEquals(200, full.statusCode());
        byte[] f = full.body();
        assertTrue((f[0] & 0xFF) == 0xFF && (f[1] & 0xFF) == 0xD8, "stored as JPEG");
        java.awt.image.BufferedImage fi = javax.imageio.ImageIO.read(new java.io.ByteArrayInputStream(f));
        assertTrue(Math.max(fi.getWidth(), fi.getHeight()) <= 1200, "resized: " + fi.getWidth() + "x" + fi.getHeight());
        assertTrue(f.length < big.length / 2, "compressed: " + f.length + " vs " + big.length);
        HttpResponse<byte[]> thumb = pubBytes("/api/public/images/" + imgId + "?size=thumb", "shop2");
        assertEquals(200, thumb.statusCode());
        assertTrue(thumb.body().length < f.length, "thumbnail is smaller");

        // another shop's address cannot fetch it
        assertEquals(404, pubBytes("/api/public/images/" + imgId, "shop1").statusCode());

        // main photo and the per-part limit (default 5)
        for (int i = 0; i < 4; i++) expect(201, upload("/api/product-images?productId=" + p2, owner2Tok, "b" + i + ".png", samplePng(400, 300)), "photo " + (i + 2));
        expect(400, upload("/api/product-images?productId=" + p2, owner2Tok, "c.png", samplePng(400, 300)), "sixth photo refused");

        // by part number (bulk): known and unknown numbers
        expect(404, upload("/api/product-images/by-part?partNumber=NOPE-999", owner2Tok, "x.png", samplePng(100, 100)), "unknown part number");

        // hiding the part hides its photos from the public
        long hid = num(call("GET", "/api/products?q=HID-2", owner2Tok, null).body(), "id");
        expect(201, upload("/api/product-images?productId=" + hid, owner2Tok, "h.png", samplePng(300, 300)), "photo on hidden part");
        long hidImg = num(call("GET", "/api/product-images?productId=" + hid, owner2Tok, null).body(), "id");
        assertEquals(404, pubBytes("/api/public/images/" + hidImg, "shop2").statusCode());

        // delete
        assertTrue(call("DELETE", "/api/product-images/" + imgId, owner2Tok, null).status() < 300, "delete photo");
        assertEquals(404, pubBytes("/api/public/images/" + imgId, "shop2").statusCode());
    }

    @Test @Order(18)
    void websitePagesEnquiriesAndDocuments() throws Exception {
        String bodyOk = "{\"name\":\"Ravi\",\"phone\":\"9876543210\",\"partNumber\":\"ISO-2\",\"quantity\":\"2\","
                + "\"message\":\"Need price for this part\"}";

        // a shop without the module has no website, so no contact form either
        expect(404, callWith("POST", "/api/public/enquiries", null, bodyOk, "X-Shop-Code", "shop1"), "shop1 has no website");

        expect(201, callWith("POST", "/api/public/enquiries", null, bodyOk, "X-Shop-Code", "shop2"), "customer sends enquiry");
        expect(400, callWith("POST", "/api/public/enquiries", null,
                "{\"name\":\"X\",\"phone\":\"abc\",\"message\":\"hi\"}", "X-Shop-Code", "shop2"), "bad phone");
        expect(400, callWith("POST", "/api/public/enquiries", null,
                "{\"name\":\"\",\"phone\":\"9876543210\",\"message\":\"hi\"}", "X-Shop-Code", "shop2"), "name required");
        // bot trap: accepted silently, nothing stored
        expect(201, callWith("POST", "/api/public/enquiries", null,
                "{\"name\":\"Bot\",\"phone\":\"9876543210\",\"message\":\"spam\",\"website\":\"http://spam\"}",
                "X-Shop-Code", "shop2"), "bot trap");
        // still no other writes through the public door
        expect(405, callWith("PUT", "/api/public/enquiries", null, bodyOk, "X-Shop-Code", "shop2"), "only POST");
        expect(405, callWith("POST", "/api/public/documents", null, "{}", "X-Shop-Code", "shop2"), "no document upload from public");

        // the owner sees it; other shops do not
        Resp inbox = call("GET", "/api/website-enquiries", owner2Tok, null);
        expect(200, inbox, "owner inbox");
        assertTrue(inbox.body().contains("Ravi") && inbox.body().contains("ISO-2"), inbox.body());
        assertFalse(inbox.body().contains("spam"), "bot message stored: " + inbox.body());
        assertTrue(call("GET", "/api/website-enquiries/new-count", owner2Tok, null).body().contains("\"count\":1"), "new count");
        refused(call("GET", "/api/website-enquiries", owner1Tok, null), "shop1 has no website module");
        expect(401, call("GET", "/api/website-enquiries", null, null), "login needed");
        long eid = num(inbox.body(), "id");
        assertTrue(call("PUT", "/api/website-enquiries/" + eid + "/done", owner2Tok, null).status() < 300, "mark done");
        assertTrue(call("GET", "/api/website-enquiries/new-count", owner2Tok, null).body().contains("\"count\":0"), "count after done");

        // extra settings show on the public site
        expect(200, call("PUT", "/api/website-settings", owner2Tok,
                "{\"enabled\":true,\"showPrice\":true,\"theme\":\"BLACK_YELLOW\",\"email\":\"shop@example.com\","
                        + "\"mapUrl\":\"https://maps.google.com/?q=shop\",\"serviceText\":\"Send a photo\",\"notice\":\"Independent dealer\"}"),
                "save extra settings");
        refused(call("PUT", "/api/website-settings", owner2Tok,
                "{\"enabled\":true,\"showPrice\":true,\"mapUrl\":\"javascript:alert(1)\"}"), "map link must be https");
        Resp site = pub("/api/public/site", "shop2");
        assertTrue(site.body().contains("shop@example.com") && site.body().contains("Independent dealer"), site.body());

        // documents: PDF only, per shop
        expect(400, upload("/api/website-documents?title=Fake", owner2Tok, "a.pdf", "not a pdf".getBytes()), "text is not a pdf");
        byte[] pdf = "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF".getBytes();
        expect(201, upload("/api/website-documents?title=Price%20list", owner2Tok, "a.pdf", pdf), "upload pdf");
        refused(upload("/api/website-documents?title=Nope", owner1Tok, "a.pdf", pdf), "shop1 has no module");
        Resp docs = pub("/api/public/documents", "shop2");
        expect(200, docs, "public documents");
        assertTrue(docs.body().contains("Price list"), docs.body());
        long did = num(docs.body(), "id");
        HttpResponse<byte[]> got = pubBytes("/api/public/documents/" + did, "shop2");
        assertEquals(200, got.statusCode());
        assertTrue(got.headers().firstValue("Content-Type").orElse("").contains("pdf"), "served as pdf");
        assertEquals(404, pubBytes("/api/public/documents/" + did, "shop1").statusCode());
        assertTrue(call("DELETE", "/api/website-documents/" + did, owner2Tok, null).status() < 300, "delete document");
        assertFalse(pub("/api/public/documents", "shop2").body().contains("Price list"), "deleted document still listed");

        // newest-first listing for the home page
        expect(200, pub("/api/public/products?sort=new&size=8", "shop2"), "latest parts");
    }

    @Test @Order(19)
    void seoFilesAndCertificateCheck() throws Exception {
        Resp map = pub("/api/public/sitemap.xml", "shop2");
        expect(200, map, "sitemap");
        assertTrue(map.body().contains("https://shop2.") && map.body().contains("/part/" + p2), map.body());
        assertFalse(map.body().contains("/part/" + p1), "other shop's part in sitemap: " + map.body());
        long hidden = num(call("GET", "/api/products?q=HID-2", owner2Tok, null).body(), "id");
        assertFalse(map.body().contains("/part/" + hidden + "<"), "hidden part in sitemap");
        expect(404, pub("/api/public/sitemap.xml", "shop1"), "no sitemap without the website");

        Resp robots = pub("/api/public/robots.txt", "shop2");
        expect(200, robots, "robots");
        assertTrue(robots.body().contains("Sitemap: https://shop2."), robots.body());

        // certificate check needs no shop in the address; yes only for a live site
        expect(200, callWith("GET", "/api/public/tls-check?domain=shop2.achux.in", null, null, null, null), "live site gets a certificate");
        expect(404, callWith("GET", "/api/public/tls-check?domain=shop1.achux.in", null, null, null, null), "no website module");
        expect(404, callWith("GET", "/api/public/tls-check?domain=nosuchshop.achux.in", null, null, null, null), "unknown shop");
        expect(404, callWith("GET", "/api/public/tls-check?domain=evil.example.com", null, null, null, null), "foreign domain");
        expect(404, callWith("GET", "/api/public/tls-check?domain=a.b.shop2.achux.in", null, null, null, null), "nested name");
        expect(404, callWith("GET", "/api/public/tls-check", null, null, null, null), "no domain");
    }

    @Test @Order(20)
    void billingOffersLastThreePricesOfAPart() {
        String base = "{\"partNumber\":\"PRC-1\",\"name\":\"Price test part\",\"gstRate\":18,\"purchasePrice\":60,";
        Resp created = call("POST", "/api/products", owner1Tok, base + "\"mrp\":100,\"sellingPrice\":100,\"openingStock\":30}");
        expect(201, created, "create part");
        long pid = num(created.body(), "id");
        String path = "/api/products/" + pid;

        // a new part has one price, and a second shop cannot read it
        Resp one = call("GET", path + "/prices", owner1Tok, null);
        expect(200, one, "prices of new part");
        assertEquals(1, Pattern.compile("\"current\"").matcher(one.body()).results().count(), one.body());
        assertTrue(call("GET", path + "/prices", owner2Tok, null).status() >= 400, "other shop's prices");

        // two price changes: current + the two older ones, newest first
        expect(200, call("PUT", path, owner1Tok, base + "\"mrp\":110,\"sellingPrice\":110}"), "price to 110");
        expect(200, call("PUT", path, owner1Tok, base + "\"mrp\":120,\"sellingPrice\":120}"), "price to 120");
        // saving again with the same price adds nothing
        expect(200, call("PUT", path, owner1Tok, base + "\"mrp\":120,\"sellingPrice\":120}"), "same price again");
        Resp three = call("GET", path + "/prices", owner1Tok, null);
        java.util.List<String> sells = Pattern.compile("\"sellingPrice\":([0-9.]+)").matcher(three.body())
                .results().map(m -> m.group(1)).toList();
        assertEquals(java.util.List.of(120, 110, 100), sells.stream().map(x -> new BigDecimal(x).intValue()).toList(), three.body());

        // changing only the selling price (same MRP) adds no entry; the current price just takes the new selling price
        expect(200, call("PUT", path, owner1Tok, base + "\"mrp\":120,\"sellingPrice\":115}"), "selling price only");
        Resp same = call("GET", path + "/prices", owner1Tok, null);
        assertEquals(2, Pattern.compile("\"id\":(\\d+)").matcher(same.body()).results().count(), same.body());
        assertTrue(same.body().contains("\"sellingPrice\":115"), same.body());
        // saving an edit that does not touch the prices adds nothing either
        expect(200, call("PUT", path, owner1Tok, base.replace("Price test part", "Price test part 2") + "\"mrp\":120,\"sellingPrice\":115}"), "rename only");
        assertEquals(2, Pattern.compile("\"id\":(\\d+)").matcher(call("GET", path + "/prices", owner1Tok, null).body()).results().count());

        // a fourth price pushes the oldest out
        expect(200, call("PUT", path, owner1Tok, base + "\"mrp\":130,\"sellingPrice\":130}"), "price to 130");
        Resp now = call("GET", path + "/prices", owner1Tok, null);
        assertFalse(now.body().contains("\"sellingPrice\":100"), "oldest price still offered: " + now.body());
        java.util.List<Long> ids = Pattern.compile("\"id\":(\\d+)").matcher(now.body()).results()
                .map(m -> Long.parseLong(m.group(1))).toList();
        assertEquals(2, ids.size(), now.body());          // the two older prices (current has no id)
        long id120 = ids.get(0), id110 = ids.get(1);

        // bill at the current price, then at an older price chosen from the list
        Resp cur = call("POST", "/api/invoices", owner1Tok, "{\"items\":[{\"productId\":" + pid + ",\"quantity\":1}]}");
        expect(201, cur, "bill at current price");
        assertTrue(cur.body().contains("\"unitPrice\":130"), cur.body());
        Resp old = call("POST", "/api/invoices", owner1Tok,
                "{\"items\":[{\"productId\":" + pid + ",\"quantity\":2,\"priceId\":" + id110 + "}]}");
        expect(201, old, "bill at the older price");
        assertTrue(old.body().contains("\"unitPrice\":110"), old.body());
        assertTrue(old.body().contains("\"grandTotal\":220"), old.body());

        // a price id that is not one of this part's offered prices is refused, also another part's / shop's
        refused(call("POST", "/api/invoices", owner1Tok,
                "{\"items\":[{\"productId\":" + pid + ",\"quantity\":1,\"priceId\":999999}]}"), "unknown price id");
        refused(call("POST", "/api/invoices", owner1Tok,
                "{\"items\":[{\"productId\":" + p1 + ",\"quantity\":1,\"priceId\":" + id120 + "}]}"), "price of another part");
        refused(call("POST", "/api/invoices", owner2Tok,
                "{\"items\":[{\"productId\":" + p2 + ",\"quantity\":1,\"priceId\":" + id120 + "}]}"), "price of another shop");
    }

    @Test @Order(21)
    void bulkPhotoNamesWebsiteFaviconAndSeparateLogo() throws Exception {
        // part numbers with "/" arrive from file names as 320:04134 (Mac) or 320-04134
        expect(201, call("POST", "/api/products", owner2Tok,
                "{\"partNumber\":\"320/04134\",\"name\":\"Slash part\",\"gstRate\":18,\"mrp\":50,"
                        + "\"purchasePrice\":20,\"sellingPrice\":40,\"openingStock\":5}"), "part with a slash");
        byte[] pic = samplePng(300, 200);
        expect(201, upload("/api/product-images/by-part?partNumber=320%3A04134", owner2Tok, "a.png", pic), "name with colon");
        expect(201, upload("/api/product-images/by-part?partNumber=320-04134", owner2Tok, "b.png", pic), "name with dash");
        expect(201, upload("/api/product-images/by-part?partNumber=320/04134", owner2Tok, "c.png", pic), "exact number");
        expect(404, upload("/api/product-images/by-part?partNumber=320%3A99999", owner2Tok, "d.png", pic), "no such part");
        // another shop's part cannot be matched this way
        expect(404, upload("/api/product-images/by-part?partNumber=ISO-1", owner2Tok, "e.png", pic), "other shop's part number");

        // the website uses the shop's own icon (Shop settings), nothing until one is uploaded
        assertEquals(404, pubBytes("/api/public/favicon", "shop2").statusCode());
        expect(200, upload("/api/branding/favicon", owner2Tok, "f.png", samplePng(32, 32)), "upload favicon");
        HttpResponse<byte[]> fav = pubBytes("/api/public/favicon", "shop2");
        assertEquals(200, fav.statusCode());
        assertTrue(fav.headers().firstValue("Content-Type").orElse("").contains("png"), "favicon type");
        assertTrue(pub("/api/public/site", "shop2").body().contains("\"hasFavicon\":true"), "site says it has an icon");

        // website logo: the print logo until a separate website logo is uploaded
        byte[] printLogo = samplePng(100, 40), siteLogo = samplePng(150, 60);
        expect(200, upload("/api/branding/logo", owner2Tok, "p.png", printLogo), "print logo");
        assertTrue(java.util.Arrays.equals(printLogo, pubBytes("/api/public/logo", "shop2").body()), "website shows the print logo");
        refused(upload("/api/branding/site-logo", null, "w.png", siteLogo), "site logo needs a login");
        expect(200, upload("/api/branding/site-logo", owner2Tok, "w.png", siteLogo), "website logo");
        assertTrue(java.util.Arrays.equals(siteLogo, pubBytes("/api/public/logo", "shop2").body()), "website shows its own logo");
        assertTrue(call("GET", "/api/branding", owner2Tok, null).body().contains("\"hasSiteLogo\":true"), "branding says so");
        assertTrue(call("DELETE", "/api/branding/site-logo", owner2Tok, null).status() < 300, "remove website logo");
        assertTrue(java.util.Arrays.equals(printLogo, pubBytes("/api/public/logo", "shop2").body()), "back to the print logo");
        // the other shop's logo is untouched
        assertFalse(call("GET", "/api/branding", owner1Tok, null).body().contains("\"hasSiteLogo\":true"), "shop1 got a site logo");
    }

    @Test @Order(22)
    void walkInNameAndPhoneAreOptionalAndShown() throws Exception {
        Resp named = call("POST", "/api/invoices", owner2Tok,
                "{\"walkInName\":\"Murugan\",\"walkInPhone\":\"98765 43210\","
                + "\"items\":[{\"productId\":" + p2 + ",\"quantity\":1}]}");
        expect(201, named, "named walk-in bill");
        assertTrue(named.body().contains("Murugan") && named.body().contains("9876543210"), named.body());
        long id = num(named.body(), "id");
        assertTrue(call("GET", "/api/invoices/" + id, owner2Tok, null).body().contains("Murugan"), "reloaded bill");
        assertTrue(call("GET", "/api/invoices?q=Murugan", owner2Tok, null).body().contains("Murugan (walk-in)"), "list shows name");
        assertFalse(call("GET", "/api/invoices?q=Murugan", owner1Tok, null).body().contains("Murugan"), "other shop sees it");
        Resp bad = call("POST", "/api/invoices", owner2Tok,
                "{\"walkInPhone\":\"abc\",\"items\":[{\"productId\":" + p2 + ",\"quantity\":1}]}");
        assertTrue(bad.status() == 400, "bad phone: " + bad.status());
        expect(201, call("POST", "/api/invoices", owner2Tok,
                "{\"items\":[{\"productId\":" + p2 + ",\"quantity\":1}]}"), "plain walk-in still works");
    }

    @Test @Order(23)
    void homePagePhotoAndCategoryTiles() throws Exception {
        assertTrue(pubBytes("/api/public/hero", "shop2").statusCode() == 404, "no hero photo yet");
        refused(upload("/api/branding/hero", null, "h.png", samplePng(300, 120)), "hero needs a login");
        expect(200, upload("/api/branding/hero", owner2Tok, "h.png", samplePng(300, 120)), "upload hero");
        assertTrue(call("GET", "/api/branding", owner2Tok, null).body().contains("\"hasHero\":true"), "branding says hero");
        assertTrue(pubBytes("/api/public/hero", "shop2").statusCode() == 200, "public hero");
        assertTrue(pub("/api/public/site", "shop2").body().contains("\"hasHero\":true"), "site says hero");
        assertTrue(pubBytes("/api/public/hero", "shop1").statusCode() == 404, "shop1 must not get shop2's photo");
        assertTrue(pub("/api/public/categories", "shop2").body().contains("imageId"), "category tiles carry imageId");
        assertTrue(call("DELETE", "/api/branding/hero", owner2Tok, null).status() < 300, "remove hero");
        assertTrue(pubBytes("/api/public/hero", "shop2").statusCode() == 404, "hero gone");
    }

    @Test @Order(24)
    void editableContentAndGallery() throws Exception {
        // the owner's content editor is a separate switch the Super Admin controls
        expect(403, call("GET", "/api/website-content", owner2Tok, null), "content page off until Super Admin allows it");
        expect(200, call("PUT", "/api/admin/shops/" + shop2Id + "/website-content", superTok, "{\"about.title\":\"Set by admin\"}"), "super admin edits content");
        assertTrue(call("GET", "/api/admin/shops/" + shop2Id + "/website-content", superTok, null).body().contains("Set by admin"), "admin reads it back");
        assertFalse(call("GET", "/api/admin/shops/" + shop2Id + "/website-content", superTok, null).body().isEmpty(), "admin content body");
        expect(200, call("PUT", "/api/admin/shops/" + shop2Id + "/features", superTok,
                "{\"features\":[\"PURCHASES\",\"QUOTATIONS\",\"CREDIT_NOTES\",\"EWAY\",\"REPORTS\",\"WEBSITE\",\"WEBSITE_CONTENT\"]}"), "allow content editing");
        refused(call("GET", "/api/admin/shops/" + shop2Id + "/website-content", owner2Tok, null), "owner calling admin content API");
        expect(200, call("PUT", "/api/admin/shops/" + shop2Id + "/website-content", superTok, "{\"about.title\":\"\"}"), "admin clears");
        // content: save, read back, appears on the public site, reset by blanking, never leaks to another shop
        Resp put = call("PUT", "/api/website-content", owner2Tok, "{\"hose.banner\":\"Hose Crimping Kadayanallur\",\"hose.enabled\":\"true\"}");
        expect(200, put, "save content");
        assertTrue(put.body().contains("Hose Crimping Kadayanallur"), put.body());
        assertTrue(pub("/api/public/site", "shop2").body().contains("Hose Crimping Kadayanallur"), "public site carries the text");
        assertFalse(call("GET", "/api/website-content", owner1Tok, null).body().contains("Kadayanallur"), "shop1 sees shop2's text");
        assertTrue(call("PUT", "/api/website-content", owner2Tok, "{\"bad key!\":\"x\"}").status() == 400, "bad key refused");
        expect(200, call("PUT", "/api/website-content", owner2Tok, "{\"hose.banner\":\"\"}"), "blank resets");
        assertFalse(call("GET", "/api/website-content", owner2Tok, null).body().contains("Hose Crimping Kadayanallur"), "reset");

        // gallery: upload, list, public image, other shop gets nothing
        Resp up = upload("/api/website-gallery?group=hose&caption=Crimper", owner2Tok, "g.png", samplePng(400, 300));
        expect(201, up, "gallery upload");
        long gid = num(up.body(), "id");
        assertTrue(call("GET", "/api/website-gallery?group=hose", owner2Tok, null).body().contains("Crimper"), "listed");
        assertTrue(pubBytes("/api/public/gallery/" + gid + "?size=thumb", "shop2").statusCode() == 200, "public photo");
        assertTrue(pub("/api/public/gallery?group=hose", "shop2").body().contains("Crimper"), "public list");
        assertFalse(call("GET", "/api/website-gallery?group=hose", owner1Tok, null).body().contains("Crimper"), "shop1 sees shop2's photo");
        assertTrue(call("PUT", "/api/website-gallery/" + gid, owner2Tok, "{\"caption\":\"New\"}").status() < 300, "caption");
        assertTrue(call("DELETE", "/api/website-gallery/" + gid, owner2Tok, null).status() < 300, "delete");
        assertTrue(pubBytes("/api/public/gallery/" + gid, "shop2").statusCode() == 404, "gone");
    }

    @Test @Order(25)
    void catalogueDataIsPerShopAndPriceOnlyOnRequest() {
        Resp d = call("GET", "/api/website-catalogue/data?products=true&prices=false", owner2Tok, null);
        expect(200, d, "catalogue data");
        assertTrue(d.body().contains("Second Shop"), "own shop name");
        assertFalse(d.body().contains("purchasePrice"), "no cost in catalogue");
        assertFalse(call("GET", "/api/website-catalogue/data?products=true", owner1Tok, null).body().contains("Second Shop"), "shop1 must not see shop2");
        expect(401, call("GET", "/api/website-catalogue/data", null, null), "catalogue needs a login");
    }

    @Test @Order(26)
    void everyListCanBeSortedByEveryColumn() {
        String[][] lists = {
            {"/api/products", "partNumber,name,vehicles,rack,stock,mrp,selling,purchase,brand,category"},
            {"/api/customers", "name,phone,gstin,creditLimit"},
            {"/api/suppliers", "name,phone,gstin"},
            {"/api/invoices", "invoiceNo,date,customer,total,paid,due,status"},
            {"/api/credit-notes", "creditNoteNo,date,invoiceNo,customer,total,refunded"},
            {"/api/purchases", "date,supplier,supplierInvoice,total,paid,due,status"},
            {"/api/payments", "date,customer,appliedTo,amount,method,reference,status"},
            {"/api/quotations", "quotationNo,date,buyer,validUntil,total,status"},
            {"/api/enquiries", "enquiryNo,date,supplier"},
        };
        for (String[] l : lists) {
            for (String key : l[1].split(",")) {
                for (String dir : new String[] {"asc", "desc"}) {
                    expect(200, call("GET", l[0] + "?size=5&sort=" + key + "," + dir, owner1Tok, null), l[0] + " sort " + key + " " + dir);
                }
            }
            expect(200, call("GET", l[0] + "?size=5&sort=nonsense,asc", owner1Tok, null), l[0] + " unknown sort key is ignored");
        }
    }
}
