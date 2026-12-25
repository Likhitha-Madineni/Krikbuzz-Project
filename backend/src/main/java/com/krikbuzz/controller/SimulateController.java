package com.krikbuzz.controller;

import com.krikbuzz.dto.SimulateDtos.SimulateRequest;
import com.krikbuzz.simulator.BallSimulatorService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/matches/{id}")
public class SimulateController {

    private final BallSimulatorService simulatorService;

    public SimulateController(BallSimulatorService simulatorService) {
        this.simulatorService = simulatorService;
    }

    @PostMapping("/simulate")
    @PreAuthorize("hasRole('ADMIN')")
    public Object simulate(
        @PathVariable String id,
        @RequestBody(required = false) SimulateRequest request
    ) {
        return simulatorService.handleAdminAction(id, request);
    }
}
