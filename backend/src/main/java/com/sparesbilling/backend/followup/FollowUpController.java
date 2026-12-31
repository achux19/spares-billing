package com.sparesbilling.backend.followup;

import com.sparesbilling.backend.followup.FollowUpDtos.Request;
import com.sparesbilling.backend.followup.FollowUpDtos.Row;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/followups")
@RequiredArgsConstructor
@PreAuthorize("hasRole('OWNER')")
public class FollowUpController {

    private final FollowUpService service;

    @GetMapping
    public List<Row> open() { return service.open(); }

    @GetMapping("/customer/{customerId}")
    public List<Row> forCustomer(@PathVariable Long customerId) { return service.forCustomer(customerId); }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public void create(@Valid @RequestBody Request req) { service.create(req); }

    @PostMapping("/{id}/done")
    public void done(@PathVariable Long id) { service.done(id); }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable Long id) { service.delete(id); }
}
