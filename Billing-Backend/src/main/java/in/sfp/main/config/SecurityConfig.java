package in.sfp.main.config;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {

        @Autowired
        private JwtAuthenticationFilter jwtAuthFilter;

        @Bean
        public PasswordEncoder passwordEncoder() {
                return new BCryptPasswordEncoder();
        }

        @Bean
        public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {

                // Register JWT filter before UsernamePasswordAuthenticationFilter
                http.addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

                http
                                .cors(cors -> cors.configurationSource(corsConfigurationSource()))
                                .csrf(csrf -> csrf.disable())

                                .authorizeHttpRequests(auth -> auth
                                                // ---- PUBLIC API endpoints (no login needed) ----
                                                .requestMatchers(
                                                                // Auth endpoints
                                                                "/billing-app/api/login",
                                                                "/billing-app/api/Login",
                                                                "/billing-app/api/logout",
                                                                "/billing-app/api/saveAccessRequests",
                                                                "/billing-app/api/forgot-password-request",
                                                                "/billing-app/api/reset-password-view",
                                                                "/billing-app/api/reset-password",
                                                                "/billing-app/api/setup-password",
                                                                // Public page-serving API routes
                                                                "/billing-app/api/MainDashboard",
                                                                "/billing-app/api/HowItWorks",
                                                                "/billing-app/api/HelpSupport",
                                                                "/billing-app/api/RequestAccess",
                                                                // Internal & diagnostic
                                                                "/billing-app/api/internal/**",
                                                                "/billing-app/api/user/context",
                                                                "/api-diag/**",
                                                                "/",
                                                                "/index.html",
                                                                "/favicon.ico",
                                                                "/billing-app/api/pdfs/**")
                                                .permitAll()

                                                // ---- Forwarded requests (Internal rendering) ----
                                                .dispatcherTypeMatchers(jakarta.servlet.DispatcherType.FORWARD)
                                                .permitAll()

                                                // ---- Frontend static resources (HTML pages, assets) ----
                                                .requestMatchers(
                                                                "/pages/**",
                                                                "/css/**",
                                                                "/js/**",
                                                                "/images/**",
                                                                "/videos/**",
                                                                "/fragments/**",
                                                                "/webjars/**",
                                                                "/pdfs/**")
                                                .permitAll()

                                                // ---- Admin-only endpoints ----
                                                .requestMatchers(
                                                                "/billing-app/api/admin/**",
                                                                "/billing-app/api/getAllClients",
                                                                "/billing-app/api/ManageAccessRequests",
                                                                "/billing-app/api/ManageClients")
                                                .hasRole("ADMIN")

                                                .requestMatchers(
                                                                "/billing-app/api/generateBill",
                                                                "/billing-app/api/GenerateBill",
                                                                "/billing-app/api/GenerateEWayBill",
                                                                "/billing-app/api/EWayBill/save")
                                                .hasRole("CLIENT")

                                                .requestMatchers(
                                                                "/billing-app/api/EWayBillLogs",
                                                                "/billing-app/api/EWayBill/Detail/**",
                                                                "/billing-app/api/EWayBill/logs",
                                                                "/billing-app/api/email/**",
                                                                "/billing-app/api/whatsapp/**")
                                                .hasAnyRole("ADMIN", "CLIENT")

                                                // ---- Error page & Root ----
                                                .requestMatchers("/error", "/", "/index.html", "/favicon.ico")
                                                .permitAll()

                                                // ---- Everything else requires authentication ----
                                                .anyRequest().authenticated())

                                // Stateless — no server-side sessions for auth
                                .sessionManagement(session -> session
                                                .sessionCreationPolicy(SessionCreationPolicy.STATELESS))

                                .headers(headers -> headers
                                                .frameOptions(frame -> frame.disable()));

                return http.build();
        }

        @Bean
        public org.springframework.web.cors.CorsConfigurationSource corsConfigurationSource() {
                org.springframework.web.cors.CorsConfiguration configuration = new org.springframework.web.cors.CorsConfiguration();
                configuration.addAllowedOriginPattern("*");
                configuration.addAllowedMethod("*");
                configuration.addAllowedHeader("*");
                configuration.setAllowCredentials(true);
                org.springframework.web.cors.UrlBasedCorsConfigurationSource source = new org.springframework.web.cors.UrlBasedCorsConfigurationSource();
                source.registerCorsConfiguration("/**", configuration);
                return source;
        }
}
