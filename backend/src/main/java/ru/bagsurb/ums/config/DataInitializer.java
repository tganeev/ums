package ru.bagsurb.ums.config;

import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;
import ru.bagsurb.ums.model.*;
import ru.bagsurb.ums.repository.*;

import java.util.List;

@Component
@RequiredArgsConstructor
public class DataInitializer implements CommandLineRunner {
    private final UserRepository userRepository;
    private final DepartmentRepository departmentRepository;
    private final StageRepository stageRepository;

    @Override
    public void run(String... args) {
        if (userRepository.findByUsername("admin").isEmpty()) {
            userRepository.save(User.builder().username("admin").password("admin").build());
        }

        if (departmentRepository.count() == 0) {
            List<Department> deps = List.of(
                    Department.builder().name("Учебный отдел").subLabel("Academic office").icon("fa-calendar-alt").sortOrder(1).build(),
                    Department.builder().name("Деканаты").subLabel("Deans").icon("fa-building").sortOrder(2).build(),
                    Department.builder().name("Кафедры").subLabel("Chairs").icon("fa-chalkboard").sortOrder(3).build(),
                    Department.builder().name("Преподаватели").subLabel("Teachers").icon("fa-user-tie").sortOrder(4).build(),
                    Department.builder().name("Администратор ИС / IT").subLabel("IT / Admin").icon("fa-server").sortOrder(5).build(),
                    Department.builder().name("Студенты").subLabel("Students").icon("fa-user-graduate").sortOrder(6).build(),
                    Department.builder().name("Отдел кадров").subLabel("HR").icon("fa-users").sortOrder(7).build(),
                    Department.builder().name("Бухгалтерия").subLabel("Finance").icon("fa-coins").sortOrder(8).build()
            );
            departmentRepository.saveAll(deps);
        }

        if (stageRepository.count() == 0) {
            List<Stage> stages = List.of(
                    Stage.builder().name("Сбор учебных планов и нагрузок").subLabel("Data collection").icon("fa-file-import").sortOrder(1).build(),
                    Stage.builder().name("Распределение учебной нагрузки").subLabel("Workload distribution").icon("fa-share-alt").sortOrder(2).build(),
                    Stage.builder().name("Формирование учебных поручений").subLabel("Teaching assignments").icon("fa-file-signature").sortOrder(3).build(),
                    Stage.builder().name("Планирование слотов и аудиторий").subLabel("Slots & rooms").icon("fa-door-open").sortOrder(4).build(),
                    Stage.builder().name("Проверка конфликтов").subLabel("Conflict detection").icon("fa-triangle-exclamation").sortOrder(5).build(),
                    Stage.builder().name("Генерация и оптимизация").subLabel("Generation & optimization").icon("fa-wand-magic-sparkles").sortOrder(6).build(),
                    Stage.builder().name("Согласование и утверждение").subLabel("Approval").icon("fa-check-double").sortOrder(7).build(),
                    Stage.builder().name("Публикация и уведомления").subLabel("Publishing & notifications").icon("fa-bullhorn").sortOrder(8).build(),
                    Stage.builder().name("Корректировки и переносы").subLabel("Changes & rescheduling").icon("fa-rotate").sortOrder(9).build(),
                    Stage.builder().name("Отчётность и аналитика").subLabel("Reporting & analytics").icon("fa-chart-pie").sortOrder(10).build()
            );
            stageRepository.saveAll(stages);
        }
    }
}
