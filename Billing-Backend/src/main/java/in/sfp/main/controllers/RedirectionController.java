package in.sfp.main.controllers;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

/**
 * RedirectionController
 *
 * Handles legacy Thymeleaf-style routes and redirects/forwards them
 * to the new static HTML pages in /pages/**.
 *
 * This is more reliable than WebMvcConfigurer's addViewControllers
 * in modern Spring Boot versions which can sometimes be bypassed
 * by resource handlers.
 */
@Controller
public class RedirectionController {

    @GetMapping("/")
    public String index() {
        return "forward:/pages/MainDashboard.html";
    }

    @GetMapping("/index.html")
    public String indexHtml() {
        return "forward:/pages/MainDashboard.html";
    }

    @GetMapping("/billing-app/api/MainDashboard")
    public String mainDashboard() {
        return "forward:/pages/MainDashboard.html";
    }

    @GetMapping("/billing-app/api/HowItWorks")
    public String howItWorks() {
        return "forward:/pages/HowItWorks.html";
    }

    @GetMapping("/billing-app/api/HelpSupport")
    public String helpSupport() {
        return "forward:/pages/HelpSupport.html";
    }

    @GetMapping("/billing-app/api/RequestAccess")
    public String requestAccess() {
        return "forward:/pages/RequestAccess.html";
    }

    @GetMapping("/billing-app/api/Login")
    public String loginPage() {
        return "forward:/pages/Login.html";
    }

    // --- Authenticated Pages ---

    @GetMapping("/billing-app/api/Dashboard")
    public String dashboard() {
        return "forward:/pages/Dashboard.html";
    }

    @GetMapping("/billing-app/api/Profile")
    public String profile() {
        return "forward:/pages/Profile.html";
    }

    @GetMapping("/billing-app/api/Reports")
    public String reports() {
        return "forward:/pages/Reports.html";
    }

    @GetMapping("/billing-app/api/ManageCategories")
    public String categories() {
        return "forward:/pages/ManageCategories.html";
    }

    @GetMapping("/billing-app/api/ManageStocks")
    public String stocks() {
        return "forward:/pages/ManageStocks.html";
    }

    @GetMapping("/billing-app/api/GenerateBill")
    public String generateBill() {
        return "forward:/pages/GenerateProductBill.html";
    }

    @GetMapping("/billing-app/api/GenerateServiceBill")
    public String generateServiceBill() {
        return "forward:/pages/GenerateServiceBill.html";
    }

    @GetMapping("/billing-app/api/ManageAccessRequests")
    public String accessRequests() {
        return "forward:/pages/PendingAccessRequests.html";
    }

    @GetMapping("/billing-app/api/ManageClients")
    public String clients() {
        return "forward:/pages/ManageClients.html";
    }

    // --- Parameterized Redirections (Mapping Path Variables to Query Params if needed) ---
    // Note: Most static JS looks at location.search or parses the URL

    @GetMapping("/billing-app/api/Reports/BillDetail/{id}")
    public String billDetailForward(@org.springframework.web.bind.annotation.PathVariable String id) {
        return "forward:/pages/BillDetail.html?id=" + id;
    }

    @GetMapping("/billing-app/api/getCategoryDetails/{id}")
    public String categoryDetailsForward(@org.springframework.web.bind.annotation.PathVariable String id) {
        return "forward:/pages/CategoryDetails.html?id=" + id;
    }

    @GetMapping("/billing-app/api/getStockDetails/{id}")
    public String stockDetailsForward(@org.springframework.web.bind.annotation.PathVariable String id) {
        return "forward:/pages/StockDetails.html?id=" + id;
    }

    @GetMapping("/billing-app/api/EditStock/{id}")
    public String editStockForward(@org.springframework.web.bind.annotation.PathVariable String id) {
        return "forward:/pages/StockForm.html?id=" + id;
    }
}
