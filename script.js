// ====== ОСНОВНЫЕ МОДУЛИ ======

// Модуль для работы с localStorage
const storageModule = (() => {
    function getItem(key, defaultValue = []) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error(`Ошибка при чтении ${key}:`, error);
            return defaultValue;
        }
    }

    function setItem(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error(`Ошибка при сохранении ${key}:`, error);
            return false;
        }
    }

    function clearItem(key) {
        localStorage.removeItem(key);
    }

    return { getItem, setItem, clearItem };
})();

// Ключи для localStorage
const STORAGE_KEYS = {
    HABITS: 'habits',
    REMINDERS: 'reminders',
    USERNAME: 'username'
};

// Модуль привычек (УПРОЩЕННЫЙ И РАБОЧИЙ)
const habitModule = (() => {
    function loadHabits() {
        return JSON.parse(localStorage.getItem('habits')) || [];
    }

    function saveHabits(habits) {
        localStorage.setItem('habits', JSON.stringify(habits));
    }

    function addHabit(name, category = 'other') {
        const habits = loadHabits();
        const newHabit = {
            id: Date.now(),
            name: name.trim(),
            category: category,
            completedDates: [],
            streak: 0,
            bestStreak: 0
        };
        
        habits.push(newHabit);
        saveHabits(habits);
        renderHabits();
        updateDashboardStats();
        return newHabit;
    }

    function completeHabit(id) {
        const habits = loadHabits();
        const habitIndex = habits.findIndex(habit => habit.id === id);
        
        if (habitIndex === -1) return false;
        
        const habit = habits[habitIndex];
        const today = new Date().toDateString();
        
        if (!habit.completedDates.includes(today)) {
            habit.completedDates.push(today);
            habit.streak += 1;
            
            if (habit.streak > habit.bestStreak) {
                habit.bestStreak = habit.streak;
            }
            
            saveHabits(habits);
            renderHabits();
            updateDashboardStats();
            return true;
        }
        
        return false;
    }

    function deleteHabit(id) {
        let habits = loadHabits();
        habits = habits.filter(habit => habit.id !== id);
        saveHabits(habits);
        renderHabits();
        updateDashboardStats();
        return habits;
    }

    function getStatistics() {
        const habits = loadHabits();
        const today = new Date().toDateString();
        
        const totalHabits = habits.length;
        const completedToday = habits.filter(habit => 
            habit.completedDates.includes(today)
        ).length;
        
        const bestStreak = habits.reduce((max, habit) => 
            Math.max(max, habit.bestStreak), 0
        );
        
        // Прогресс за неделю
        const weekProgress = [];
        for (let i = 6; i >= 0; i--) {
            const date = new Date();
            date.setDate(date.getDate() - i);
            const dateStr = date.toDateString();
            
            const completedOnDay = habits.filter(habit => 
                habit.completedDates.includes(dateStr)
            ).length;
            
            weekProgress.push({
                date: date.toLocaleDateString('ru-RU', { weekday: 'short' }),
                completed: completedOnDay,
                total: totalHabits
            });
        }
        
        return {
            totalHabits,
            completedToday,
            bestStreak,
            weekProgress,
            habits: habits
        };
    }

    function renderHabits() {
        const container = document.getElementById('habits-container');
        if (!container) return;
        
        const habits = loadHabits();
        
        if (habits.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-clipboard-list"></i>
                    <h3>Нет привычек</h3>
                    <p>Добавьте свою первую привычку!</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = habits.map(habit => `
            <div class="habit-item">
                <div class="habit-info">
                    <div class="habit-header">
                        <h3>${habit.name}</h3>
                        <span class="habit-category">
                            ${habit.category === 'health' ? 'Здоровье' : 
                              habit.category === 'learning' ? 'Обучение' :
                              habit.category === 'productivity' ? 'Продуктивность' :
                              habit.category === 'hobbies' ? 'Хобби' : 'Другое'}
                        </span>
                    </div>
                    <div class="habit-stats">
                        <span class="stat">
                            <i class="fas fa-fire"></i> ${habit.streak} дней
                        </span>
                        <span class="stat">
                            <i class="fas fa-trophy"></i> ${habit.bestStreak} дней
                        </span>
                    </div>
                </div>
                <div class="habit-actions">
                    <button class="btn btn-success" onclick="window.habitModuleComplete(${habit.id})">
                        <i class="fas fa-check"></i> Выполнено
                    </button>
                    <button class="btn btn-danger" onclick="window.habitModuleDelete(${habit.id})">
                        <i class="fas fa-trash"></i> Удалить
                    </button>
                </div>
            </div>
        `).join('');
    }

    return {
        loadHabits,
        addHabit,
        completeHabit,
        deleteHabit,
        getStatistics,
        renderHabits
    };
})();

// Глобальные функции для кнопок (работают всегда!)
window.habitModuleComplete = function(id) {
    if (habitModule.completeHabit(id)) {
        showToast('Привычка отмечена как выполненная!', 'success');
    } else {
        showToast('Эта привычка уже выполнена сегодня', 'info');
    }
};

window.habitModuleDelete = function(id) {
    if (confirm('Удалить эту привычку?')) {
        habitModule.deleteHabit(id);
        showToast('Привычка удалена!', 'success');
    }
};

// Модуль напоминаний
const reminderModule = (() => {
    function loadReminders() {
        return JSON.parse(localStorage.getItem('reminders')) || [];
    }

    function saveReminders(reminders) {
        localStorage.setItem('reminders', JSON.stringify(reminders));
    }

    function addReminder(name, time) {
        const reminders = loadReminders();
        const newReminder = {
            id: Date.now(),
            name: name.trim(),
            time,
            enabled: true
        };
        
        reminders.push(newReminder);
        saveReminders(reminders);
        renderReminders();
        return newReminder;
    }

    function deleteReminder(id) {
        let reminders = loadReminders();
        reminders = reminders.filter(reminder => reminder.id !== id);
        saveReminders(reminders);
        renderReminders();
        return reminders;
    }

    function editReminder(id) {
        const reminders = loadReminders();
        const reminderToEdit = reminders.find(reminder => reminder.id === id);
        
        if (!reminderToEdit) return;
        
        // Заполнение полей формы для редактирования
        document.getElementById('reminder-name').value = reminderToEdit.name;
        document.getElementById('reminder-time').value = reminderToEdit.time;
        
        // Показываем модальное окно
        const modal = document.getElementById('edit-modal');
        if (modal) {
            modal.style.display = 'block';
            document.getElementById('edit-reminder-id').value = id;
            document.getElementById('edit-reminder-name').value = reminderToEdit.name;
            document.getElementById('edit-reminder-time').value = reminderToEdit.time;
        }
    }

    function renderReminders() {
        const container = document.getElementById('reminders-container');
        if (!container) return;
        
        const reminders = loadReminders();
        
        if (reminders.length === 0) {
            container.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-bell-slash"></i>
                    <h3>Нет напоминаний</h3>
                    <p>Добавьте свое первое напоминание!</p>
                </div>
            `;
            return;
        }
        
        container.innerHTML = reminders.map(reminder => `
            <div class="reminder-item">
                <div class="reminder-info">
                    <div class="reminder-header">
                        <h3>${reminder.name}</h3>
                        <span class="reminder-time">
                            <i class="fas fa-clock"></i> ${reminder.time}
                        </span>
                    </div>
                </div>
                <div class="reminder-actions">
                    <button class="btn btn-warning" onclick="window.reminderModuleEdit(${reminder.id})">
                        <i class="fas fa-edit"></i> Редактировать
                    </button>
                    <button class="btn btn-danger" onclick="window.reminderModuleDelete(${reminder.id})">
                        <i class="fas fa-trash"></i> Удалить
                    </button>
                </div>
            </div>
        `).join('');
    }

    return {
        loadReminders,
        addReminder,
        deleteReminder,
        editReminder,
        renderReminders
    };
})();

// Глобальные функции для напоминаний
window.reminderModuleDelete = function(id) {
    if (confirm('Удалить это напоминание?')) {
        reminderModule.deleteReminder(id);
        showToast('Напоминание удалено!', 'success');
    }
};

window.reminderModuleEdit = function(id) {
    reminderModule.editReminder(id);
};

// Модуль пользователя
const userModule = (() => {
    function getUsername() {
        return localStorage.getItem('username') || 'Пользователь';
    }
    
    function setUsername(name) {
        localStorage.setItem('username', name.trim());
        updateWelcomeMessage();
    }
    
    function updateWelcomeMessage() {
        const usernameElement = document.getElementById('username');
        if (usernameElement) {
            usernameElement.textContent = getUsername();
        }
    }
    
    function initUser() {
        updateWelcomeMessage();
        
        // Добавляем возможность изменения имени
        const usernameElement = document.getElementById('username');
        if (usernameElement) {
            usernameElement.addEventListener('click', () => {
                const newName = prompt('Введите ваше имя:', getUsername());
                if (newName && newName.trim()) {
                    setUsername(newName);
                    showToast('Имя обновлено!', 'success');
                }
            });
            
            usernameElement.style.cursor = 'pointer';
            usernameElement.title = 'Кликните чтобы изменить имя';
        }
    }
    
    return {
        getUsername,
        setUsername,
        initUser
    };
})();

// ====== ОСНОВНАЯ ИНИЦИАЛИЗАЦИЯ ======
document.addEventListener('DOMContentLoaded', () => {
    // Инициализация темы
    initTheme();
    
    // Инициализация мобильного меню
    initMobileMenu();
    
    // Инициализация пользователя
    userModule.initUser();
    
    // Инициализация страниц
    initPages();
});

// ====== ОБЩИЕ ФУНКЦИИ ======
function initTheme() {
    const themeToggle = document.getElementById('theme-toggle');
    const html = document.documentElement;
    
    // Проверяем сохраненную тему
    const savedTheme = localStorage.getItem('theme') || 'light';
    html.setAttribute('data-theme', savedTheme);
    
    if (themeToggle) {
        // Обновляем иконку кнопки
        updateThemeIcon(savedTheme);
        
        themeToggle.addEventListener('click', () => {
            const currentTheme = html.getAttribute('data-theme');
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            
            html.setAttribute('data-theme', newTheme);
            localStorage.setItem('theme', newTheme);
            updateThemeIcon(newTheme);
            showToast(`Тема изменена на ${newTheme === 'light' ? 'светлую' : 'тёмную'}`, 'info');
        });
    }
}

function updateThemeIcon(theme) {
    const themeToggle = document.getElementById('theme-toggle');
    if (themeToggle) {
        const icon = themeToggle.querySelector('i');
        if (icon) {
            icon.className = theme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
        }
    }
}

function initMobileMenu() {
    const menuToggle = document.querySelector('.menu-toggle');
    const navMenu = document.querySelector('.nav-menu');
    
    if (menuToggle && navMenu) {
        menuToggle.addEventListener('click', () => {
            navMenu.classList.toggle('active');
            const icon = menuToggle.querySelector('i');
            if (icon) {
                icon.className = navMenu.classList.contains('active') ? 'fas fa-times' : 'fas fa-bars';
            }
        });
        
        // Закрытие меню при клике на ссылку
        document.querySelectorAll('.nav-menu a').forEach(link => {
            link.addEventListener('click', () => {
                navMenu.classList.remove('active');
                const icon = menuToggle.querySelector('i');
                if (icon) {
                    icon.className = 'fas fa-bars';
                }
            });
        });
    }
}

function initPages() {
    // Инициализация конкретной страницы
    const path = window.location.pathname;
    const page = path.substring(path.lastIndexOf('/') + 1) || 'index.html';
    
    switch(page) {
        case 'dashboard.html':
            initDashboard();
            break;
        case 'stats.html':
            initStats();
            break;
        case 'reminders.html':
            initReminders();
            break;
        case 'index.html':
            initHome();
            break;
    }
}

// ====== ГЛАВНАЯ СТРАНИЦА ======
function initHome() {
    // Анимация для карточек на главной
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animated');
            }
        });
    }, observerOptions);

    document.querySelectorAll('.feature-card, .step, .testimonial-card').forEach(el => {
        observer.observe(el);
    });
}

// ====== ЛИЧНЫЙ КАБИНЕТ (dashboard.html) ======
function initDashboard() {
    // Форма добавления привычки
    const habitForm = document.getElementById('habit-form');
    const habitFormContainer = document.getElementById('habit-form-container');
    const addHabitBtn = document.getElementById('add-habit-btn');
    const cancelHabitBtn = document.getElementById('cancel-habit-btn');
    
    // Показываем/скрываем форму
    if (addHabitBtn && habitFormContainer) {
        addHabitBtn.addEventListener('click', () => {
            habitFormContainer.style.display = 'block';
            addHabitBtn.style.display = 'none';
            document.getElementById('habit-name').focus();
        });
    }
    
    if (cancelHabitBtn && habitFormContainer) {
        cancelHabitBtn.addEventListener('click', () => {
            habitFormContainer.style.display = 'none';
            if (addHabitBtn) addHabitBtn.style.display = 'inline-flex';
            habitForm.reset();
        });
    }
    
    // Обработка формы
    if (habitForm) {
        habitForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const habitName = document.getElementById('habit-name').value.trim();
            const habitCategory = document.getElementById('habit-category').value;
            
            if (!habitName) {
                showToast('Введите название привычки', 'error');
                return;
            }
            
            habitModule.addHabit(habitName, habitCategory);
            showToast(`Привычка "${habitName}" добавлена!`, 'success');
            
            // Скрываем форму и сбрасываем
            habitForm.reset();
            habitFormContainer.style.display = 'none';
            if (addHabitBtn) addHabitBtn.style.display = 'inline-flex';
        });
    }
    
    // Инициализация календаря
    initCalendar();
    
    // Рендерим привычки и статистику
    habitModule.renderHabits();
    updateDashboardStats();
}

function updateDashboardStats() {
    const stats = habitModule.getStatistics();
    const habits = stats.habits;
    
    // Обновляем статистику
    const totalHabits = habits.length;
    const today = new Date().toDateString();
    const completedToday = habits.filter(habit => 
        habit.completedDates.includes(today)
    ).length;
    
    // Находим лучшую серию среди всех привычек
    const bestStreak = habits.reduce((max, habit) => 
        Math.max(max, habit.bestStreak), 0
    );
    
    // Рассчитываем успешность (процент выполненных привычек сегодня)
    const successRate = totalHabits > 0 ? 
        Math.round((completedToday / totalHabits) * 100) : 0;
    
    // Обновляем DOM элементы
    if (document.getElementById('today-stats')) {
        document.getElementById('today-stats').textContent = 
            `${completedToday} из ${totalHabits}`;
    }
    
    if (document.getElementById('current-streak')) {
        const currentStreak = habits.reduce((total, habit) => total + habit.streak, 0) / totalHabits || 0;
        document.getElementById('current-streak').textContent = 
            `${Math.round(currentStreak)} дней`;
    }
    
    if (document.getElementById('best-streak-dash')) {
        document.getElementById('best-streak-dash').textContent = 
            `${bestStreak} дней`;
    }
    
    if (document.getElementById('success-rate')) {
        document.getElementById('success-rate').textContent = 
            `${successRate}%`;
    }
}

function initCalendar() {
    const calendarView = document.getElementById('calendar-view');
    if (!calendarView) return;
    
    const today = new Date();
    const year = today.getFullYear();
    const month = today.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    let calendarHTML = `
        <div class="calendar-header">
            <h3>${today.toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' })}</h3>
        </div>
        <div class="calendar-grid">
            <div class="calendar-weekday">Пн</div>
            <div class="calendar-weekday">Вт</div>
            <div class="calendar-weekday">Ср</div>
            <div class="calendar-weekday">Чт</div>
            <div class="calendar-weekday">Пт</div>
            <div class="calendar-weekday">Сб</div>
            <div class="calendar-weekday">Вс</div>
    `;
    
    // Пустые ячейки до первого дня месяца
    for (let i = 0; i < firstDay.getDay(); i++) {
        calendarHTML += '<div class="calendar-day empty"></div>';
    }
    
    // Дни месяца
    const habits = habitModule.loadHabits();
    for (let day = 1; day <= lastDay.getDate(); day++) {
        const date = new Date(year, month, day);
        const dateStr = date.toDateString();
        
        // Подсчитываем выполненные привычки за этот день
        const completedOnDay = habits.filter(habit => 
            habit.completedDates.includes(dateStr)
        ).length;
        
        const isToday = date.toDateString() === today.toDateString();
        const isCompleted = completedOnDay > 0;
        
        calendarHTML += `
            <div class="calendar-day ${isToday ? 'today' : ''} ${isCompleted ? 'completed' : ''}">
                <span class="day-number">${day}</span>
                ${isCompleted ? 
                    `<span class="day-progress">${completedOnDay}</span>` : 
                    ''
                }
            </div>
        `;
    }
    
    calendarHTML += '</div>';
    calendarView.innerHTML = calendarHTML;
}

// ====== СТАТИСТИКА (stats.html) ======
function initStats() {
    // Кнопка экспорта
    const exportBtn = document.getElementById('export-data');
    if (exportBtn) {
        exportBtn.addEventListener('click', () => {
            exportData();
        });
    }
    
    // Обновляем статистику
    updateStatistics();
    
    // Создаем графики
    createCharts();
}

function updateStatistics() {
    const stats = habitModule.getStatistics();
    const habits = stats.habits;
    
    // Обновляем общую статистику
    if (document.getElementById('total-habits')) {
        document.getElementById('total-habits').textContent = stats.totalHabits;
    }
    
    if (document.getElementById('success-rate-stat')) {
        const successRate = stats.totalHabits > 0 ? 
            Math.round((stats.completedToday / stats.totalHabits) * 100) : 0;
        document.getElementById('success-rate-stat').textContent = `${successRate}%`;
    }
    
    if (document.getElementById('total-days')) {
        const totalDays = habits.reduce((total, habit) => 
            total + habit.completedDates.length, 0
        );
        document.getElementById('total-days').textContent = totalDays;
    }
    
    if (document.getElementById('completion-rate')) {
        const totalPossible = stats.totalHabits * 30;
        const totalCompleted = habits.reduce((total, habit) => 
            total + habit.completedDates.length, 0
        );
        const completionRate = totalPossible > 0 ? 
            Math.round((totalCompleted / totalPossible) * 100) : 0;
        document.getElementById('completion-rate').textContent = `${completionRate}%`;
    }
    
    // Обновляем таблицу привычек
    const habitsList = document.getElementById('habits-stats-list');
    if (habitsList) {
        habitsList.innerHTML = habits.map(habit => `
            <tr>
                <td>${habit.name}</td>
                <td>${habit.category === 'health' ? 'Здоровье' : 
                      habit.category === 'learning' ? 'Обучение' :
                      habit.category === 'productivity' ? 'Продуктивность' :
                      habit.category === 'hobbies' ? 'Хобби' : 'Другое'}</td>
                <td>${habit.completedDates.length}</td>
                <td>${habit.streak} дней</td>
                <td>${habit.bestStreak} дней</td>
                <td>
                    <div class="progress-bar small">
                        <div class="progress-fill" style="width: ${Math.min(100, (habit.streak / 30) * 100)}%"></div>
                    </div>
                    ${Math.min(100, Math.round((habit.streak / 30) * 100))}%
                </td>
            </tr>
        `).join('');
    }
    
    // Обновляем инсайты
    updateInsights(habits);
}

function createCharts() {
    const stats = habitModule.getStatistics();
    
    // График прогресса
    const progressCtx = document.getElementById('progressChart');
    if (progressCtx) {
        const labels = stats.weekProgress.map(day => day.date);
        const data = stats.weekProgress.map(day => day.completed);
        
        new Chart(progressCtx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [{
                    label: 'Выполнено привычек',
                    data: data,
                    borderColor: '#4361ee',
                    backgroundColor: 'rgba(67, 97, 238, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.3,
                    pointBackgroundColor: '#4361ee',
                    pointBorderColor: '#ffffff',
                    pointBorderWidth: 2
                }]
            },
            options: {
                responsive: true,
                plugins: {
                    legend: {
                        display: false
                    }
                }
            }
        });
    }
}

function updateInsights(habits) {
    if (habits.length === 0) return;
    
    // Лучшая привычка
    const bestHabit = habits.reduce((best, habit) => 
        habit.streak > best.streak ? habit : best
    );
    
    // Рекомендация
    let recommendation = 'Добавьте больше привычек для получения рекомендаций';
    if (habits.length > 0) {
        const totalCompleted = habits.reduce((total, habit) => 
            total + habit.completedDates.length, 0
        );
        const totalPossible = habits.length * 30;
        const completionRate = Math.round((totalCompleted / totalPossible) * 100);
        
        if (completionRate < 30) {
            recommendation = 'Попробуйте установить меньше привычек, но выполнять их регулярно';
        } else if (completionRate < 60) {
            recommendation = 'Отличный старт! Продолжайте в том же духе';
        } else {
            recommendation = 'Потрясающие результаты! Добавьте новые привычки для развития';
        }
    }
    
    // Обновляем DOM
    if (document.getElementById('best-habit')) {
        document.getElementById('best-habit').textContent = 
            `${bestHabit.name} (${bestHabit.streak} дней подряд)`;
    }
    
    if (document.getElementById('recommendation')) {
        document.getElementById('recommendation').textContent = recommendation;
    }
}

function exportData() {
    const data = {
        habits: habitModule.loadHabits(),
        reminders: reminderModule.loadReminders(),
        username: userModule.getUsername(),
        exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    
    a.href = url;
    a.download = `habit-flow-backup-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    showToast('Данные успешно экспортированы', 'success');
}

// ====== НАПОМИНАНИЯ (reminders.html) ======
function initReminders() {
    // Кнопка включения уведомлений
    const enableBtn = document.getElementById('enable-notifications');
    if (enableBtn) {
        enableBtn.addEventListener('click', () => {
            if (!('Notification' in window)) {
                showToast('Браузер не поддерживает уведомления', 'error');
                return;
            }
            
            if (Notification.permission === 'granted') {
                showToast('Уведомления уже включены', 'info');
            } else if (Notification.permission !== 'denied') {
                Notification.requestPermission().then(permission => {
                    if (permission === 'granted') {
                        showToast('Уведомления включены!', 'success');
                        enableBtn.innerHTML = '<i class="fas fa-bell"></i> Уведомления включены';
                        enableBtn.disabled = true;
                    }
                });
            } else {
                showToast('Разрешите уведомления в настройках браузера', 'error');
            }
        });
    }
    
    // Форма напоминания
    const reminderForm = document.getElementById('reminder-form');
    if (reminderForm) {
        reminderForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const name = document.getElementById('reminder-name').value.trim();
            const time = document.getElementById('reminder-time').value;
            
            if (!name || !time) {
                showToast('Заполните все обязательные поля', 'error');
                return;
            }
            
            reminderModule.addReminder(name, time);
            showToast('Напоминание добавлено!', 'success');
            reminderForm.reset();
        });
    }
    
    // Форма редактирования напоминания
    const editReminderForm = document.getElementById('edit-reminder-form');
    if (editReminderForm) {
        editReminderForm.addEventListener('submit', (e) => {
            e.preventDefault();
            
            const id = Number(document.getElementById('edit-reminder-id').value);
            const name = document.getElementById('edit-reminder-name').value.trim();
            const time = document.getElementById('edit-reminder-time').value;
            
            if (!name || !time) {
                showToast('Заполните все поля', 'error');
                return;
            }
            
            // Закрываем модальное окно
            closeEditModal();
        });
    }
    
    // Закрытие модального окна
    const closeModalBtn = document.querySelector('.close-modal');
    const modal = document.getElementById('edit-modal');
    
    if (closeModalBtn) {
        closeModalBtn.addEventListener('click', closeEditModal);
    }
    
    if (modal) {
        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                closeEditModal();
            }
        });
    }
    
    // Рендерим напоминания
    reminderModule.renderReminders();
}

function closeEditModal() {
    const modal = document.getElementById('edit-modal');
    if (modal) {
        modal.style.display = 'none';
    }
    const form = document.getElementById('edit-reminder-form');
    if (form) {
        form.reset();
    }
}

// ====== УТИЛИТЫ ДЛЯ УВЕДОМЛЕНИЙ ======
function showToast(message, type = 'info') {
    // Создаем элемент уведомления
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    toast.innerHTML = `
        <div class="toast-content">
            <i class="fas fa-${getToastIcon(type)}"></i>
            <span>${message}</span>
        </div>
        <button class="toast-close"><i class="fas fa-times"></i></button>
    `;
    
    // Добавляем в body
    document.body.appendChild(toast);
    
    // Анимация появления
    setTimeout(() => {
        toast.classList.add('show');
    }, 10);
    
    // Закрытие по кнопке
    const closeBtn = toast.querySelector('.toast-close');
    closeBtn.addEventListener('click', () => {
        toast.classList.remove('show');
        setTimeout(() => {
            if (toast.parentNode) {
                toast.parentNode.removeChild(toast);
            }
        }, 300);
    });
    
    // Автоматическое закрытие
    setTimeout(() => {
        if (toast.parentNode) {
            toast.classList.remove('show');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.parentNode.removeChild(toast);
                }
            }, 300);
        }
    }, 4000);
}

function getToastIcon(type) {
    switch(type) {
        case 'success': return 'check-circle';
        case 'error': return 'exclamation-circle';
        case 'warning': return 'exclamation-triangle';
        default: return 'info-circle';
    }
}

// ====== ГЛОБАЛЬНЫЙ ОБЪЕКТ ======
window.HabitFlow = {
    habits: habitModule,
    reminders: reminderModule,
    user: userModule,
    
    clearAllData: () => {
        if (confirm('Вы уверены, что хотите удалить ВСЕ данные?')) {
            localStorage.removeItem('habits');
            localStorage.removeItem('reminders');
            localStorage.removeItem('username');
            localStorage.removeItem('theme');
            
            location.reload();
        }
    },
    
    exportData: exportData
};