// DOM Elements
const taskList = document.getElementById('task-list');
const newTaskInput = document.getElementById('new-task-input');
const addTaskBtn = document.getElementById('add-task-btn');
const searchInput = document.getElementById('search-input');
const filterTabs = document.querySelectorAll('.filter-tab');
const taskCount = document.getElementById('task-count');
const clearAllBtn = document.getElementById('clear-all-btn');

// State variables
let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
let currentFilter = 'all';
let searchTerm = '';

// Initialize the app
function init() {
    renderTasks();
    updateTaskCount();
    updateClearButton();
    
    // Event Listeners
    addTaskBtn.addEventListener('click', addTask);
    newTaskInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') addTask();
    });
    
    searchInput.addEventListener('input', (e) => {
        searchTerm = e.target.value.toLowerCase();
        renderTasks();
    });
    
    filterTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            filterTabs.forEach(t => t.classList.remove('active'));
            tab.classList.add('active');
            currentFilter = tab.dataset.filter;
            renderTasks();
        });
    });
    
    clearAllBtn.addEventListener('click', clearAllTasks);
    
    // Focus on input when page loads
    newTaskInput.focus();
}

// Add a new task with animation
function addTask() {
    const taskText = newTaskInput.value.trim();
    if (taskText === '') {
        showNotification('Please enter a task!', 'warning');
        return;
    }
    
    const newTask = {
        id: Date.now(),
        text: taskText,
        completed: false,
        createdAt: new Date().toISOString()
    };
    
    tasks.unshift(newTask); // Add to beginning for better UX
    saveTasks();
    renderTasks();
    updateTaskCount();
    updateClearButton();
    
    // Clear input and focus
    newTaskInput.value = '';
    newTaskInput.focus();
    
    showNotification('Task added successfully!', 'success');
}

// Render tasks based on filter and search
function renderTasks() {
    taskList.innerHTML = '';
    
    let filteredTasks = tasks;
    
    // Apply search filter
    if (searchTerm) {
        filteredTasks = filteredTasks.filter(task => 
            task.text.toLowerCase().includes(searchTerm)
        );
    }
    
    // Apply status filter
    if (currentFilter === 'active') {
        filteredTasks = filteredTasks.filter(task => !task.completed);
    } else if (currentFilter === 'completed') {
        filteredTasks = filteredTasks.filter(task => task.completed);
    }
    
    // Show empty state if no tasks
    if (filteredTasks.length === 0) {
        const emptyState = document.createElement('div');
        emptyState.className = 'empty-state';
        
        let icon, message, subtext;
        
        if (tasks.length === 0) {
            icon = 'fas fa-clipboard-list';
            message = 'No tasks yet';
            subtext = 'Add your first task above to get started!';
        } else if (searchTerm) {
            icon = 'fas fa-search';
            message = 'No tasks found';
            subtext = 'Try adjusting your search terms';
        } else {
            icon = 'fas fa-check-circle';
            message = `No ${currentFilter} tasks`;
            subtext = currentFilter === 'completed' ? 'Complete some tasks to see them here!' : 'All tasks are completed!';
        }
        
        emptyState.innerHTML = `
            <i class="${icon}"></i>
            <p>${message}</p>
            <p class="subtext">${subtext}</p>
        `;
        
        taskList.appendChild(emptyState);
        return;
    }
    
    // Render each task with staggered animation
    filteredTasks.forEach((task, index) => {
        setTimeout(() => {
            const taskItem = createTaskElement(task);
            taskList.appendChild(taskItem);
        }, index * 50);
    });
}

// Create individual task element
function createTaskElement(task) {
    const taskItem = document.createElement('li');
    taskItem.className = 'task-item';
    taskItem.dataset.id = task.id;
    
    taskItem.innerHTML = `
        <input type="checkbox" class="task-checkbox" ${task.completed ? 'checked' : ''}>
        <span class="task-text ${task.completed ? 'completed' : ''}">${task.text}</span>
        <div class="task-actions">
            <button class="edit-btn" title="Edit task">
                <i class="fas fa-edit"></i>
            </button>
            <button class="delete-btn" title="Delete task">
                <i class="fas fa-trash"></i>
            </button>
        </div>
    `;
    
    // Add event listeners
    const checkbox = taskItem.querySelector('.task-checkbox');
    const editBtn = taskItem.querySelector('.edit-btn');
    const deleteBtn = taskItem.querySelector('.delete-btn');
    const taskText = taskItem.querySelector('.task-text');
    
    checkbox.addEventListener('change', () => toggleTaskCompletion(task.id));
    deleteBtn.addEventListener('click', () => deleteTask(task.id));
    editBtn.addEventListener('click', () => enableTaskEdit(task.id, taskText));
    
    return taskItem;
}

// Toggle task completion status
function toggleTaskCompletion(taskId) {
    tasks = tasks.map(task => 
        task.id === taskId ? {...task, completed: !task.completed} : task
    );
    saveTasks();
    renderTasks();
    updateTaskCount();
    updateClearButton();
    
    const task = tasks.find(t => t.id === taskId);
    const message = task.completed ? 'Task completed!' : 'Task marked as active';
    showNotification(message, 'success');
}

// Delete a task
function deleteTask(taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        tasks = tasks.filter(task => task.id !== taskId);
        saveTasks();
        renderTasks();
        updateTaskCount();
        updateClearButton();
        showNotification('Task deleted!', 'error');
    }
}

// Enable task editing
function enableTaskEdit(taskId, taskTextElement) {
    const currentText = taskTextElement.textContent;
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'task-input-edit';
    input.value = currentText;
    
    taskTextElement.replaceWith(input);
    input.focus();
    input.select();
    
    const saveEdit = () => {
        const newText = input.value.trim();
        if (newText && newText !== currentText) {
            tasks = tasks.map(task => 
                task.id === taskId ? {...task, text: newText} : task
            );
            saveTasks();
            showNotification('Task updated!', 'success');
        }
        renderTasks();
    };
    
    const cancelEdit = () => {
        renderTasks();
    };
    
    input.addEventListener('blur', saveEdit);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            saveEdit();
        } else if (e.key === 'Escape') {
            cancelEdit();
        }
    });
}

// Clear all tasks
function clearAllTasks() {
    if (tasks.length === 0) {
        showNotification('No tasks to clear!', 'warning');
        return;
    }
    
    if (confirm('Are you sure you want to delete ALL tasks? This action cannot be undone.')) {
        tasks = [];
        saveTasks();
        renderTasks();
        updateTaskCount();
        updateClearButton();
        showNotification('All tasks cleared!', 'error');
    }
}

// Update task count
function updateTaskCount() {
    const activeTasks = tasks.filter(task => !task.completed).length;
    const totalTasks = tasks.length;
    
    if (totalTasks === 0) {
        taskCount.textContent = '0 items left';
    } else {
        taskCount.textContent = `${activeTasks} item${activeTasks !== 1 ? 's' : ''} left`;
    }
}

// Update clear button state
function updateClearButton() {
    clearAllBtn.disabled = tasks.length === 0;
}

// Save tasks to localStorage
function saveTasks() {
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

// Show notification
function showNotification(message, type = 'info') {
    // Remove existing notification
    const existingNotification = document.querySelector('.notification');
    if (existingNotification) {
        existingNotification.remove();
    }
    
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;
    notification.textContent = message;
    
    // Add styles for notification
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: ${type === 'success' ? '#10b981' : type === 'error' ? '#ef4444' : type === 'warning' ? '#f59e0b' : '#6366f1'};
        color: white;
        padding: 12px 20px;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        z-index: 1000;
        animation: slideInRight 0.3s ease-out;
    `;
    
    document.body.appendChild(notification);
    
    // Remove after 3 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-in';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add CSS for notification animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(100%);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(100%);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Initialize the app when DOM is loaded
document.addEventListener('DOMContentLoaded', init);