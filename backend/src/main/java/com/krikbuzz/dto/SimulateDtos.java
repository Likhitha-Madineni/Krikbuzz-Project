package com.krikbuzz.dto;

public class SimulateDtos {

    public record SimulateRequest(
        String action,       // "step", "start", "pause", "reset"
        Integer runs,        // optional forced runs (0..6) for step
        Boolean wicket,      // optional forced wicket
        String extraType     // optional NONE, WIDE, NO_BALL, BYE, LEG_BYE
    ) {}
}
