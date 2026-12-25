package com.krikbuzz.security;

public enum Role {
    FAN,
    ADMIN;

    /** Name used in API responses: "fan" or "admin". */
    public String label() {
        return name().toLowerCase();
    }
}
