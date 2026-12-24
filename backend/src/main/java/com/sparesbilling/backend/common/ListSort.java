package com.sparesbilling.backend.common;

import jakarta.persistence.criteria.CriteriaBuilder;
import jakarta.persistence.criteria.CriteriaQuery;
import jakarta.persistence.criteria.Expression;
import jakarta.persistence.criteria.Order;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Click-to-sort for list screens. The screen sends sort=key,asc or sort=key,desc. Only the keys registered here
 * work, so nobody can sort by a column they should not see. Anything unknown keeps the screen's normal order.
 */
public final class ListSort<T> {

    /** Builds the ORDER BY part for one column. */
    @FunctionalInterface
    public interface Col<T> {
        Expression<?> expr(Root<T> root, CriteriaQuery<?> query, CriteriaBuilder cb);
    }

    private final Map<String, Col<T>> cols = new LinkedHashMap<>();
    private final Sort defaultSort;

    public ListSort(Sort defaultSort) {
        this.defaultSort = defaultSort;
    }

    /** A plain column. */
    public ListSort<T> value(String key, String property) {
        cols.put(key, (r, q, cb) -> r.get(property));
        return this;
    }

    /** A text column, sorted ignoring capital letters. */
    public ListSort<T> text(String key, String property) {
        cols.put(key, (r, q, cb) -> cb.lower(r.<String>get(property)));
        return this;
    }

    /** A name found through an id column, for example the customer name of an invoice. */
    public ListSort<T> lookup(String key, String idProperty, Class<?> entity, String nameProperty) {
        cols.put(key, (r, q, cb) -> nameOf(r, q, cb, idProperty, entity, nameProperty));
        return this;
    }

    /** Any other expression (a total, a due amount, a joined name). */
    public ListSort<T> calc(String key, Col<T> col) {
        cols.put(key, col);
        return this;
    }

    public static <E> Expression<String> nameOf(Root<E> root, CriteriaQuery<?> query, CriteriaBuilder cb,
                                                String idProperty, Class<?> entity, String nameProperty) {
        Subquery<String> sub = query.subquery(String.class);
        Root<?> e = sub.from(entity);
        sub.select(cb.lower(e.<String>get(nameProperty))).where(cb.equal(e.get("id"), root.get(idProperty)));
        return sub;
    }

    private String key(String sort) {
        if (sort == null || sort.isBlank()) return null;
        String k = sort.split(",", 2)[0].trim();
        return cols.containsKey(k) ? k : null;
    }

    private static boolean desc(String sort) {
        String[] p = sort.split(",", 2);
        return p.length > 1 && p[1].trim().equalsIgnoreCase("desc");
    }

    public boolean knows(String sort) {
        return key(sort) != null;
    }

    /** The page request: unsorted when a column is chosen (the specification orders), else the normal order. */
    public PageRequest page(int page, int size, String sort) {
        int p = Math.max(page, 0);
        int s = Math.min(Math.max(size, 1), 100);
        return key(sort) == null ? PageRequest.of(p, s, defaultSort) : PageRequest.of(p, s);
    }

    /** Adds the chosen ORDER BY to a specification. The id is the tie-breaker so pages never repeat a row. */
    public Specification<T> apply(Specification<T> spec, String sort) {
        String k = key(sort);
        if (k == null) return spec;
        boolean d = desc(sort);
        Col<T> col = cols.get(k);
        return (root, query, cb) -> {
            Predicate predicate = spec.toPredicate(root, query, cb);
            Class<?> type = query.getResultType();
            if (type != Long.class && type != long.class) {      // not the count query
                Expression<?> e = col.expr(root, query, cb);
                Order main = d ? cb.desc(e) : cb.asc(e);
                query.orderBy(main, d ? cb.desc(root.get("id")) : cb.asc(root.get("id")));
            }
            return predicate;
        };
    }

    /** For repository queries written in JPQL: a normal Spring Sort on allowed properties. */
    public static PageRequest simple(int page, int size, String sort, Map<String, String> allowedText,
                                     Map<String, String> allowedValue, Sort defaultSort) {
        int p = Math.max(page, 0);
        int s = Math.min(Math.max(size, 1), 100);
        if (sort != null && !sort.isBlank()) {
            String[] parts = sort.split(",", 2);
            String k = parts[0].trim();
            Sort.Direction dir = parts.length > 1 && parts[1].trim().equalsIgnoreCase("desc")
                    ? Sort.Direction.DESC : Sort.Direction.ASC;
            if (allowedText.containsKey(k)) {
                return PageRequest.of(p, s, Sort.by(new Sort.Order(dir, allowedText.get(k)).ignoreCase())
                        .and(Sort.by(dir, "id")));
            }
            if (allowedValue.containsKey(k)) {
                return PageRequest.of(p, s, Sort.by(dir, allowedValue.get(k)).and(Sort.by(dir, "id")));
            }
        }
        return PageRequest.of(p, s, defaultSort);
    }
}
