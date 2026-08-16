import { useState, useEffect } from "react";
import { LocalNotifications } from "@capacitor/local-notifications";
import "./App.css";

function App() {
  const [task, setTask] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("personal");

  const today = new Date();

  const [dueDate, setDueDate] = useState(
    today.toISOString().split("T")[0]
  );

  const [reminder, setReminder] = useState(
    today.toTimeString().slice(0, 5)
  );

  const [color, setColor] = useState("#8b5cf6");
  const [darkMode, setDarkMode] = useState(false);

  const [tasks, setTasks] = useState(() => {
    const savedTasks = localStorage.getItem("tasks");
    return savedTasks ? JSON.parse(savedTasks) : [];
  });

  // Save tasks
  useEffect(() => {
    localStorage.setItem("tasks", JSON.stringify(tasks));
  }, [tasks]);

  // Request notification permission when app starts
  useEffect(() => {
    const setupNotifications = async () => {
      try {
        const permission =
          await LocalNotifications.requestPermissions();

        console.log("Notification permission:", permission);
      } catch (error) {
        console.error("Notification permission error:", error);
      }
    };

    setupNotifications();
  }, []);

  // Check notification permission
  const checkNotificationPermission = async () => {
    try {
      const permission =
        await LocalNotifications.checkPermissions();

      console.log("Current notification permission:", permission);

      if (permission.display !== "granted") {
        const result =
          await LocalNotifications.requestPermissions();

        console.log("Requested notification permission:", result);

        if (result.display !== "granted") {
          alert(
            "Dovio does not have notification permission. Please allow notifications in Android Settings."
          );

          return false;
        }
      }

      return true;
    } catch (error) {
      console.error("Notification permission error:", error);

      alert("Could not get notification permission.");

      return false;
    }
  };

  // Test notification
  const testNotification = async () => {
    const allowed = await checkNotificationPermission();

    if (!allowed) {
      return;
    }

    try {
      const notificationId = Math.floor(
        Math.random() * 1000000
      );

      console.log("Scheduling test notification...");

      await LocalNotifications.schedule({
        notifications: [
          {
            id: notificationId,
            title: "Dovio Reminder 🔔",
            body: "Your test reminder is working!",
            schedule: {
              at: new Date(Date.now() + 10000),
              allowWhileIdle: true,
            },
          },
        ],
      });

      console.log("Test notification scheduled.");

      alert("Test notification scheduled. Wait 10 seconds.");
    } catch (error) {
      console.error(
        "Could not schedule notification:",
        error
      );

      alert(
        "Notification could not be scheduled. Check Android Logcat."
      );
    }
  };

  // Add task
const addTask = async () => {
  if (task.trim() === "") {
    return;
  }

  const allowed = await checkNotificationPermission();

  if (!allowed) {
    return;
  }

  const newTask = {
    id: Math.floor(Date.now() / 1000),
    text: task,
    completed: false,
    priority: priority,
    category: category,
    dueDate: dueDate,
    color: color,
    reminder: reminder,
  };

  // Create reminder date
  const [year, month, day] = dueDate
    .split("-")
    .map(Number);

  const [hours, minutes] = reminder
    .split(":")
    .map(Number);

  const reminderDate = new Date(
    year,
    month - 1,
    day,
    hours,
    minutes,
    0,
    0
  );

  console.log(
    "Reminder date:",
    reminderDate.toString()
  );

  console.log(
    "Current date:",
    new Date().toString()
  );

  // Make sure reminder is in the future
  if (reminderDate <= new Date()) {
    alert(
      "Please select a future reminder time."
    );
    return;
  }

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          id: newTask.id,
          title: "Dovio Reminder 🔔",
          body: newTask.text,
          schedule: {
            at: reminderDate,
            allowWhileIdle: true,
          },
        },
      ],
    });

    console.log(
      "Reminder successfully scheduled!"
    );

    // Add task only after notification is scheduled
    setTasks((previousTasks) => [
      ...previousTasks,
      newTask,
    ]);

    setTask("");

    const now = new Date();

    setDueDate(
      now.toISOString().split("T")[0]
    );

    setReminder(
      now.toTimeString().slice(0, 5)
    );

  } catch (error) {
    console.error(
      "Reminder scheduling error:",
      error
    );

    alert(
      "Could not schedule the reminder. Check Android Logcat for the exact error."
    );
  }
};

  // Delete task
  const deleteTask = (id) => {
    setTasks((previousTasks) =>
      previousTasks.filter(
        (item) => item.id !== id
      )
    );
  };

  // Complete / Undo task
  const toggleTask = (id) => {
    setTasks((previousTasks) =>
      previousTasks.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            completed: !item.completed,
          };
        }

        return item;
      })
    );
  };

  // Edit task
  const editTask = (id) => {
    const taskToEdit = tasks.find(
      (item) => item.id === id
    );

    if (!taskToEdit) {
      return;
    }

    const newTask = prompt(
      "Edit your task:",
      taskToEdit.text
    );

    if (
      newTask === null ||
      newTask.trim() === ""
    ) {
      return;
    }

    setTasks((previousTasks) =>
      previousTasks.map((item) => {
        if (item.id === id) {
          return {
            ...item,
            text: newTask,
          };
        }

        return item;
      })
    );
  };

  // Progress
  const completedTasks = tasks.filter(
    (task) => task.completed
  ).length;

  const totalTasks = tasks.length;

  const progress =
    totalTasks === 0
      ? 0
      : Math.round(
          (completedTasks / totalTasks) * 100
        );

  // Filtering
  const filteredTasks = tasks.filter((task) => {
    if (
      filter === "active" &&
      task.completed
    ) {
      return false;
    }

    if (
      filter === "completed" &&
      !task.completed
    ) {
      return false;
    }

    if (
      !task.text
        .toLowerCase()
        .includes(search.toLowerCase())
    ) {
      return false;
    }

    return true;
  });

  return (
    <div
      className={`container ${
        darkMode ? "dark" : ""
      }`}
    >
      <div className="header">
        <h1>My Todo App</h1>

        <button
          className="dark-mode-button"
          onClick={() =>
            setDarkMode(!darkMode)
          }
        >
          {darkMode ? "☀️" : "🌙"}
        </button>
      </div>

      <div className="progress-section">
        <div className="progress-header">
          <span>Today's Progress</span>
          <span>{progress}%</span>
        </div>

        <p className="progress-count">
          {completedTasks} of {totalTasks} tasks
          completed
        </p>

        <div className="progress-bar">
          <div
            className="progress-fill"
            style={{
              width: `${progress}%`,
            }}
          />
        </div>
      </div>

      <div className="input-section">
        <input
          value={task}
          className="task-input"
          onChange={(e) =>
            setTask(e.target.value)
          }
          placeholder="Enter a task"
        />

        <select
          value={priority}
          onChange={(e) =>
            setPriority(e.target.value)
          }
        >
          <option value="low">Low</option>
          <option value="medium">
            Medium
          </option>
          <option value="high">High</option>
        </select>

        <div className="date-field">
          <input
            type="date"
            value={dueDate}
            onChange={(e) =>
              setDueDate(e.target.value)
            }
          />
        </div>

        <div className="date-field">
          <input
            type="time"
            value={reminder}
            onChange={(e) =>
              setReminder(e.target.value)
            }
          />
        </div>

        <button onClick={addTask}>
          Add
        </button>
      </div>


      <div className="filter-buttons">
        <button
          className={
            filter === "all"
              ? "active-filter"
              : ""
          }
          onClick={() =>
            setFilter("all")
          }
        >
          All
        </button>

        <button
          className={
            filter === "active"
              ? "active-filter"
              : ""
          }
          onClick={() =>
            setFilter("active")
          }
        >
          Active
        </button>

        <button
          className={
            filter === "completed"
              ? "active-filter"
              : ""
          }
          onClick={() =>
            setFilter("completed")
          }
        >
          Completed
        </button>
      </div>

      <div className="search-section">
        <input
          type="text"
          value={search}
          onChange={(e) =>
            setSearch(e.target.value)
          }
          placeholder="🔍 Search tasks..."
        />
      </div>

      <ul>
        {filteredTasks.map((task) => (
          <li
            className="task"
            key={task.id}
            style={{
              borderLeft: `6px solid ${task.color}`,
            }}
          >
            <div className="task-top">
              {task.dueDate && (
                <span className="task-date">
                  📅 {task.dueDate}
                </span>
              )}

              {task.reminder && (
                <span className="task-date">
                  ⏰ {task.reminder}
                </span>
              )}

              <span
                className={`priority ${task.priority}`}
              >
                {task.priority}
              </span>
            </div>

            <div className="task-buttons">
              <div className="task-text">
                {task.text}
              </div>

              <button
                onClick={() =>
                  toggleTask(task.id)
                }
              >
                {task.completed
                  ? "Undo"
                  : "Complete"}
              </button>

              <button
                onClick={() =>
                  editTask(task.id)
                }
              >
                Edit
              </button>

              <button
                onClick={() =>
                  deleteTask(task.id)
                }
              >
                Delete
              </button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default App;