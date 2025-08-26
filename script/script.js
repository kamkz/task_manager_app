// Task Manager Application
class TaskManager {
  constructor() {
    this.tasks = []
    this.currentEditId = null
    this.currentDeleteId = null
    this.init()
  }

  // Initialize the application
  init() {
    this.loadTasks()
    this.bindEvents()
    this.renderTasks()
    this.updateStats()
    this.updateAssigneeFilter()
  }

  // Load tasks from localStorage
  loadTasks() {
    try {
      const savedTasks = localStorage.getItem("organizationalTasks")
      this.tasks = savedTasks ? JSON.parse(savedTasks) : []
    } catch (error) {
      console.error("Error loading tasks:", error)
      this.tasks = []
    }
  }

  // Save tasks to localStorage
  saveTasks() {
    try {
      localStorage.setItem("organizationalTasks", JSON.stringify(this.tasks))
    } catch (error) {
      console.error("Error saving tasks:", error)
    }
  }

  // Generate unique ID for tasks
  generateId() {
    return Date.now().toString(36) + Math.random().toString(36).substr(2)
  }

  // Bind event listeners
  bindEvents() {
    // Add task form
    document.getElementById("taskForm").addEventListener("submit", (e) => {
      e.preventDefault()
      this.addTask()
    })

    // Edit task form
    document.getElementById("editTaskForm").addEventListener("submit", (e) => {
      e.preventDefault()
      this.saveEditTask()
    })

    // Search functionality
    document.getElementById("searchInput").addEventListener("input", (e) => {
      this.renderTasks()
    })

    // Filter and sort functionality
    document.getElementById("statusFilter").addEventListener("change", () => {
      this.renderTasks()
    })

    document.getElementById("priorityFilter").addEventListener("change", () => {
      this.renderTasks()
    })

    document.getElementById("assigneeFilter").addEventListener("change", () => {
      this.renderTasks()
    })

    document.getElementById("sortBy").addEventListener("change", () => {
      this.renderTasks()
    })

    // Modal events
    this.bindModalEvents()

    // Keyboard navigation
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.closeModals()
      }
    })
  }

  // Bind modal-specific events
  bindModalEvents() {
    // Edit modal
    const editModal = document.getElementById("editModal")
    const deleteModal = document.getElementById("deleteModal")

    // Close buttons
    editModal.querySelector(".close-btn").addEventListener("click", () => {
      this.closeModal("editModal")
    })

    deleteModal.querySelector(".close-btn").addEventListener("click", () => {
      this.closeModal("deleteModal")
    })

    // Cancel buttons
    document.getElementById("cancelEdit").addEventListener("click", () => {
      this.closeModal("editModal")
    })

    document.getElementById("cancelDelete").addEventListener("click", () => {
      this.closeModal("deleteModal")
    })

    // Confirm delete
    document.getElementById("confirmDelete").addEventListener("click", () => {
      this.confirmDeleteTask()
    })

    // Click outside modal to close
    editModal.addEventListener("click", (e) => {
      if (e.target === editModal) {
        this.closeModal("editModal")
      }
    })

    deleteModal.addEventListener("click", (e) => {
      if (e.target === deleteModal) {
        this.closeModal("deleteModal")
      }
    })
  }

  // Add new task
  addTask() {
    const form = document.getElementById("taskForm")
    const formData = new FormData(form)

    const title = formData.get("title").trim()
    const description = formData.get("description").trim()
    const dueDate = formData.get("dueDate")
    const priority = formData.get("priority")
    const assignee = formData.get("assignee").trim()

    // Validation
    if (!title) {
      this.showError("titleError", "Task title is required")
      return
    }

    // Check for duplicate tasks
    const isDuplicate = this.tasks.some(
      (task) =>
        task.title.toLowerCase() === title.toLowerCase() && task.assignee.toLowerCase() === assignee.toLowerCase(),
    )

    if (isDuplicate) {
      this.showError("titleError", "A task with this title already exists for this assignee")
      return
    }

    // Create new task
    const newTask = {
      id: this.generateId(),
      title,
      description,
      dueDate,
      priority: priority.charAt(0).toUpperCase() + priority.slice(1), // Convert to proper case
      assignee,
      status: "Pending",
      createdAt: new Date().toISOString(),
      completedAt: null,
    }

    this.tasks.push(newTask)
    this.saveTasks()
    this.renderTasks()
    this.updateStats()
    this.updateAssigneeFilter()

    // Reset form
    form.reset()
    this.clearError("titleError")

    // Show success feedback
    this.showNotification("Task added successfully!", "success")
  }

  // Show error message
  showError(elementId, message) {
    const errorElement = document.getElementById(elementId)
    errorElement.textContent = message
    errorElement.style.display = "block"
  }

  // Clear error message
  clearError(elementId) {
    const errorElement = document.getElementById(elementId)
    errorElement.textContent = ""
    errorElement.style.display = "none"
  }

  // Show notification
  showNotification(message, type = "info") {
    // Create notification element
    const notification = document.createElement("div")
    notification.className = `notification notification-${type}`
    notification.textContent = message
    notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: ${type === "success" ? "#10b981" : "#3b82f6"};
            color: white;
            padding: 12px 20px;
            border-radius: 8px;
            z-index: 1001;
            animation: slideIn 0.3s ease-out;
        `

    document.body.appendChild(notification)

    // Remove after 3 seconds
    setTimeout(() => {
      notification.remove()
    }, 3000)
  }

  // Toggle task completion
  toggleTaskCompletion(taskId) {
    const task = this.tasks.find((t) => t.id === taskId)
    if (task) {
      task.status = task.status === "Completed" ? "Pending" : "Completed"
      task.completedAt = task.status === "Completed" ? new Date().toISOString() : null
      this.saveTasks()
      this.renderTasks()
      this.updateStats()
    }
  }

  // Open edit modal
  openEditModal(taskId) {
    const task = this.tasks.find((t) => t.id === taskId)
    if (!task) return

    this.currentEditId = taskId

    // Populate form
    document.getElementById("editTaskTitle").value = task.title
    document.getElementById("editTaskDescription").value = task.description
    document.getElementById("editTaskDueDate").value = task.dueDate
    document.getElementById("editTaskPriority").value = task.priority
    document.getElementById("editTaskAssignee").value = task.assignee

    this.openModal("editModal")
  }

  // Save edited task
  saveEditTask() {
    const form = document.getElementById("editTaskForm")
    const formData = new FormData(form)

    const title = formData.get("title").trim()
    const description = formData.get("description").trim()
    const dueDate = formData.get("dueDate")
    const priority = formData.get("priority")
    const assignee = formData.get("assignee").trim()

    if (!title) {
      alert("Task title is required")
      return
    }

    const taskIndex = this.tasks.findIndex((t) => t.id === this.currentEditId)
    if (taskIndex !== -1) {
      // Check for duplicate (excluding current task)
      const isDuplicate = this.tasks.some(
        (task, index) =>
          index !== taskIndex &&
          task.title.toLowerCase() === title.toLowerCase() &&
          task.assignee.toLowerCase() === assignee.toLowerCase(),
      )

      if (isDuplicate) {
        alert("A task with this title already exists for this assignee")
        return
      }

      this.tasks[taskIndex] = {
        ...this.tasks[taskIndex],
        title,
        description,
        dueDate,
        priority: priority.charAt(0).toUpperCase() + priority.slice(1), // Convert to proper case
        assignee,
        updatedAt: new Date().toISOString(),
      }

      this.saveTasks()
      this.closeModal("editModal")
      this.showNotification("Task updated successfully!", "success")

      this.refreshApplication()
    }
  }

  // Open delete confirmation modal
  openDeleteModal(taskId) {
    const task = this.tasks.find((t) => t.id === taskId)
    if (!task) return

    this.currentDeleteId = taskId

    document.getElementById("deleteTaskTitle").textContent = task.title

    this.openModal("deleteModal")
  }

  // Confirm task deletion
  confirmDeleteTask() {
    if (this.currentDeleteId) {
      this.tasks = this.tasks.filter((t) => t.id !== this.currentDeleteId)
      this.saveTasks()
      this.closeModal("deleteModal")
      this.showNotification("Task deleted successfully!", "success")
      this.currentDeleteId = null

      this.refreshApplication()
    }
  }

  // Open modal
  openModal(modalId) {
    const modal = document.getElementById(modalId)
    modal.classList.add("show")
    modal.setAttribute("aria-hidden", "false")

    // Focus first input
    const firstInput = modal.querySelector("input, select, textarea, button")
    if (firstInput) {
      setTimeout(() => firstInput.focus(), 100)
    }
  }

  // Close modal
  closeModal(modalId) {
    const modal = document.getElementById(modalId)
    modal.classList.remove("show")
    modal.setAttribute("aria-hidden", "true")
  }

  // Close all modals
  closeModals() {
    this.closeModal("editModal")
    this.closeModal("deleteModal")
  }

  // Get filtered and sorted tasks
  getFilteredTasks() {
    let filteredTasks = [...this.tasks]

    // Search filter
    const searchTerm = document.getElementById("searchInput").value.toLowerCase().trim()
    if (searchTerm) {
      filteredTasks = filteredTasks.filter(
        (task) =>
          task.title.toLowerCase().includes(searchTerm) ||
          task.description.toLowerCase().includes(searchTerm) ||
          task.assignee.toLowerCase().includes(searchTerm),
      )
    }

    // Status filter
    const statusFilter = document.getElementById("statusFilter").value
    if (statusFilter !== "all") {
      const targetStatus = statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)
      filteredTasks = filteredTasks.filter((task) => task.status === targetStatus)
    }

    // Priority filter
    const priorityFilter = document.getElementById("priorityFilter").value
    if (priorityFilter !== "all") {
      const targetPriority = priorityFilter.charAt(0).toUpperCase() + priorityFilter.slice(1)
      filteredTasks = filteredTasks.filter((task) => task.priority === targetPriority)
    }

    // Assignee filter
    const assigneeFilter = document.getElementById("assigneeFilter").value
    if (assigneeFilter !== "all") {
      filteredTasks = filteredTasks.filter((task) => task.assignee === assigneeFilter)
    }

    // Sort tasks
    const sortBy = document.getElementById("sortBy").value
    filteredTasks.sort((a, b) => {
      switch (sortBy) {
        case "dueDate":
          if (!a.dueDate && !b.dueDate) return 0
          if (!a.dueDate) return 1
          if (!b.dueDate) return -1
          return new Date(a.dueDate) - new Date(b.dueDate)

        case "priority":
          const priorityOrder = { High: 3, Medium: 2, Low: 1 }
          return priorityOrder[b.priority] - priorityOrder[a.priority]

        case "title":
          return a.title.localeCompare(b.title)

        case "created":
          return new Date(b.createdAt) - new Date(a.createdAt)

        default:
          return 0
      }
    })

    return filteredTasks
  }

  // Render tasks
  renderTasks() {
    const taskList = document.getElementById("taskList")
    const noTasks = document.getElementById("noTasks")
    const filteredTasks = this.getFilteredTasks()

    if (filteredTasks.length === 0) {
      noTasks.style.display = "block"
      taskList.innerHTML = ""
      taskList.appendChild(noTasks)
      return
    }

    noTasks.style.display = "none"
    taskList.innerHTML = ""

    filteredTasks.forEach((task) => {
      const taskCard = this.createTaskCard(task)
      taskList.appendChild(taskCard)
    })
  }

  // Create task card element
  createTaskCard(task) {
    const card = document.createElement("div")
    card.className = `task-card ${task.status.toLowerCase()}`

    const isOverdue = task.dueDate && new Date(task.dueDate) < new Date() && task.status === "Pending"
    if (isOverdue) {
      card.classList.add("overdue")
    }

    card.setAttribute("data-task-id", task.id)

    card.innerHTML = `
            <div class="task-header">
                <h3 class="task-title">${this.escapeHtml(task.title)}</h3>
                <div class="task-actions">
                    <button class="btn btn-secondary btn-small edit-btn" 
                            data-task-id="${task.id}"
                            aria-label="Edit task">
                        Edit
                    </button>
                    <button class="btn btn-danger btn-small delete-btn" 
                            data-task-id="${task.id}"
                            aria-label="Delete task">
                        Delete
                    </button>
                </div>
            </div>
            
            ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ""}
            
            <div class="task-meta">
                <div class="meta-item">
                    <span class="meta-label">Priority:</span>
                    <span class="priority-badge priority-${task.priority.toLowerCase()}">${task.priority}</span>
                </div>
                ${
                  task.assignee
                    ? `
                <div class="meta-item">
                    <span class="meta-label">Assignee:</span>
                    <span>${this.escapeHtml(task.assignee)}</span>
                </div>`
                    : ""
                }
                ${
                  task.dueDate
                    ? `
                <div class="meta-item">
                    <span class="meta-label">Due Date:</span>
                    <span class="${isOverdue ? "overdue" : ""}">${this.formatDate(task.dueDate)}</span>
                </div>`
                    : ""
                }
            </div>
            
            <div class="task-footer">
                <label class="task-checkbox">
                    <input type="checkbox" 
                           ${task.status === "Completed" ? "checked" : ""}
                           data-task-id="${task.id}"
                           aria-label="Mark task as ${task.status === "Completed" ? "pending" : "completed"}">
                    <span>Mark as ${task.status === "Completed" ? "Pending" : "Completed"}</span>
                </label>
                <span class="task-status status-${task.status.toLowerCase()}">${task.status}</span>
            </div>
        `

    const editBtn = card.querySelector(".edit-btn")
    const deleteBtn = card.querySelector(".delete-btn")
    const checkbox = card.querySelector('input[type="checkbox"]')

    editBtn.addEventListener("click", () => this.openEditModal(task.id))
    deleteBtn.addEventListener("click", () => this.openDeleteModal(task.id))
    checkbox.addEventListener("change", () => this.toggleTaskCompletion(task.id))

    return card
  }

  // Update statistics
  updateStats() {
    const total = this.tasks.length
    const completed = this.tasks.filter((t) => t.status === "Completed").length
    const pending = total - completed

    document.getElementById("totalTasks").textContent = `${total} Total`
    document.getElementById("pendingTasks").textContent = `${pending} Pending`
    document.getElementById("completedTasks").textContent = `${completed} Completed`
  }

  // Update assignee filter options
  updateAssigneeFilter() {
    const assigneeFilter = document.getElementById("assigneeFilter")
    const assignees = [...new Set(this.tasks.map((t) => t.assignee).filter((a) => a))]

    // Clear existing options except "All"
    assigneeFilter.innerHTML = '<option value="all">All</option>'

    assignees.forEach((assignee) => {
      const option = document.createElement("option")
      option.value = assignee
      option.textContent = assignee
      assigneeFilter.appendChild(option)
    })
  }

  // Format date for display
  formatDate(dateString) {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  }

  // Escape HTML to prevent XSS
  escapeHtml(text) {
    const div = document.createElement("div")
    div.textContent = text
    return div.innerHTML
  }

  refreshApplication() {
    this.renderTasks()
    this.updateStats()
    this.updateAssigneeFilter()
  }
}

// Initialize the application when DOM is loaded
document.addEventListener("DOMContentLoaded", () => {
  window.taskManager = new TaskManager()
})

// Service Worker registration for offline functionality (optional)
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker
      .register("/sw.js")
      .then((registration) => {
        console.log("SW registered: ", registration)
      })
      .catch((registrationError) => {
        console.log("SW registration failed: ", registrationError)
      })
  })
}
