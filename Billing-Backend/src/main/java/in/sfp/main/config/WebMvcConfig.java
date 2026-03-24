package in.sfp.main.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * WebMvcConfig
 *
 * Serves the external Billing-Frontend directory as static resources.
 *
 * Why this is needed:
 *   Spring Boot's default static resource location is src/main/resources/static/.
 *   Our frontend lives in a completely separate folder (Billing-Frontend) at the
 *   same level as Billing-Backend. Without this config, requests to /pages/**,
 *   /css/**, /js/**, etc. find no file and fall through to Spring Security's
 *   anyRequest().authenticated() → 403 Forbidden.
 */
@Configuration
public class WebMvcConfig implements WebMvcConfigurer {

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {

        // Resolve the Billing-Frontend folder correctly even if it has spaces
        Path backendDir = Paths.get(System.getProperty("user.dir"));       // ...Billing-Backend
        Path frontendDir = backendDir.getParent().resolve("Billing-Frontend"); // ...Billing-Frontend

        // toUri() handles spaces and characters correctly for resource locations
        String frontendUri = frontendDir.toUri().toString();

        registry.addResourceHandler("/pages/**")
                .addResourceLocations(frontendUri + "pages/");

        registry.addResourceHandler("/css/**")
                .addResourceLocations(frontendUri + "css/");

        registry.addResourceHandler("/js/**")
                .addResourceLocations(frontendUri + "js/");

        registry.addResourceHandler("/images/**")
                .addResourceLocations(frontendUri + "images/");

        registry.addResourceHandler("/videos/**")
                .addResourceLocations(frontendUri + "videos/");

        registry.addResourceHandler("/pdfs/**")
                .addResourceLocations(frontendUri + "pdfs/");

        // Also map the legacy path used in some frontend links
        registry.addResourceHandler("/billing-app/api/pdfs/**")
                .addResourceLocations(frontendUri + "pdfs/");

        registry.addResourceHandler("/fragments/**")
                .addResourceLocations(frontendUri + "fragments/");
    }
}
