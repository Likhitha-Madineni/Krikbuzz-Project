package com.krikbuzz.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI krikbuzzOpenAPI() {
        String scheme = "bearerAuth";
        return new OpenAPI()
            .info(new Info()
                .title("Krikbuzz Live API")
                .version("1.0.0")
                .description("AI-powered real-time cricket match centre API (India AI Open Round 2)."))
            .addSecurityItem(new SecurityRequirement().addList(scheme))
            .components(new Components()
                .addSecuritySchemes(scheme, new SecurityScheme()
                    .name(scheme)
                    .type(SecurityScheme.Type.HTTP)
                    .scheme("bearer")
                    .bearerFormat("JWT")));
    }
}
