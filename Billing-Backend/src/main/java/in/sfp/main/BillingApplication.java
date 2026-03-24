package in.sfp.main;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

import org.springframework.context.annotation.Bean;
import org.springframework.boot.CommandLineRunner;
import in.sfp.main.repository.UserAccessRepo;
import in.sfp.main.models.UserAccessInfo;
import org.springframework.security.crypto.password.PasswordEncoder;

@SpringBootApplication
public class BillingApplication {

	public static void main(String[] args) {
		SpringApplication.run(BillingApplication.class, args);
	}

	@Bean
	CommandLineRunner seedAdmin(UserAccessRepo repo, PasswordEncoder encoder) {
		return args -> {
			if (repo.findByEmail("admin@sfp.in") == null) {
				UserAccessInfo admin = new UserAccessInfo();
				admin.setFullName("Platform Admin");
				admin.setEmail("admin@sfp.in");
				admin.setUsername("admin");
				admin.setPassword(encoder.encode("admin123"));
				admin.setRole("ADMIN");
				admin.setStatus("APPROVED");
				repo.save(admin);
				System.out.println("✅ DEFAULT ADMIN CREATED: admin@sfp.in / admin123");
			}
		};
	}
}
