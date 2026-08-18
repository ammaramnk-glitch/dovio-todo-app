import { useState, useEffect } from "react";
import { LocalNotifications } from "@capacitor/local-notifications";
import "./App.css";

function App() {
  // =========================================================
  // STATE
  // =========================================================

  const [task, setTask] = useState("");
  // const [search, setSearch] = useState("");
  const [priority, setPriority] = useState("medium");
  const [category, setCategory] = useState("personal");

  const [repeat, setRepeat] = useState("none");

  const [showAddTask, setShowAddTask] = useState(false);
  const [showDateTimePopup, setShowDateTimePopup] =
    useState(false);
  

  const [openMenuId, setOpenMenuId] = useState(null);

  const [editingTask, setEditingTask] = useState(null);

  const [darkMode, setDarkMode] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(
  new Date()
);
const [selectedQuickDate, setSelectedQuickDate] =
  useState("today");

  // =========================================================
  // DATE HELPERS
  // =========================================================

  const formatDate = (date) => {
    const year = date.getFullYear();

    const month = String(
      date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
      date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
  };

  const getToday = () => {
    return formatDate(new Date());
  };

  const getTomorrow = () => {
    const tomorrow = new Date();

    tomorrow.setDate(
      tomorrow.getDate() + 1
    );

    return formatDate(tomorrow);
  };

  // =========================================================
  // NEW TASK DATE/TIME
  // =========================================================

  const [dueDate, setDueDate] = useState(
    getToday()
  );

  const [reminder, setReminder] = useState(
    new Date()
      .toTimeString()
      .slice(0, 5)
  );


  // =========================================================
// CALENDAR HELPERS
// =========================================================

const getMonthName = (date) => {
  return date.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });
};

const getCalendarDays = (date) => {
  const year = date.getFullYear();
  const month = date.getMonth();

  const firstDay = new Date(
    year,
    month,
    1
  ).getDay();

  const daysInMonth = new Date(
    year,
    month + 1,
    0
  ).getDate();

  const days = [];

  // Empty spaces before first day
  for (let i = 0; i < firstDay; i++) {
    days.push(null);
  }

  // Actual days
  for (let day = 1; day <= daysInMonth; day++) {
    days.push(day);
  }

  return days;
};

const changeCalendarMonth = (amount) => {
  setCalendarMonth(
    (previous) =>
      new Date(
        previous.getFullYear(),
        previous.getMonth() + amount,
        1
      )
  );
};

const selectCalendarDate = (day) => {
  if (!day) return;

  const year = calendarMonth.getFullYear();

  const month = String(
    calendarMonth.getMonth() + 1
  ).padStart(2, "0");

  const selectedDay = String(day).padStart(2, "0");

  const selectedDate =
    `${year}-${month}-${selectedDay}`;

  setDueDate(selectedDate);
};

  // =========================================================
  // TASKS
  // =========================================================

  const [tasks, setTasks] = useState(() => {
    const savedTasks =
      localStorage.getItem("tasks");

    return savedTasks
      ? JSON.parse(savedTasks)
      : [];
  });

  // =========================================================
  // SAVE TASKS
  // =========================================================

  useEffect(() => {
    localStorage.setItem(
      "tasks",
      JSON.stringify(tasks)
    );
  }, [tasks]);

  // =========================================================
  // NOTIFICATION SETUP
  // =========================================================

  useEffect(() => {
    const setupNotifications =
      async () => {
        try {
          await LocalNotifications.registerActionTypes(
            {
              types: [
                {
                  id: "DOVIO_SNOOZE",

                  actions: [
                    {
                      id: "SNOOZE_5",
                      title:
                        "Snooze 5 min",
                    },
                    {
                      id: "SNOOZE_10",
                      title:
                        "Snooze 10 min",
                    },
                    {
                      id: "SNOOZE_30",
                      title:
                        "Snooze 30 min",
                    },
                  ],
                },
              ],
            }
          );

          const permission =
            await LocalNotifications.requestPermissions();

          console.log(
            "Notification permission:",
            permission
          );
        } catch (error) {
          console.error(
            "Notification setup error:",
            error
          );
        }
      };

    setupNotifications();
  }, []);

  // =========================================================
  // NOTIFICATION ACTION LISTENER
  // =========================================================

  useEffect(() => {
    let listenerHandle;

    const setupActionListener =
      async () => {
        listenerHandle =
          await LocalNotifications.addListener(
            "localNotificationActionPerformed",
            async (event) => {
              console.log(
                "Notification action:",
                event
              );

              const actionId =
                event.actionId;

              const notification =
                event.notification;

              if (!notification) {
                return;
              }

              const taskText =
                notification.extra
                  ?.taskText ||
                notification.body;

              if (
                actionId ===
                "SNOOZE_5"
              ) {
                await snoozeReminder(
                  taskText,
                  5
                );
              }

              if (
                actionId ===
                "SNOOZE_10"
              ) {
                await snoozeReminder(
                  taskText,
                  10
                );
              }

              if (
                actionId ===
                "SNOOZE_30"
              ) {
                await snoozeReminder(
                  taskText,
                  30
                );
              }
            }
          );
      };

    setupActionListener();

    return () => {
      if (listenerHandle) {
        listenerHandle.remove();
      }
    };
  }, []);

  // =========================================================
  // CHECK NOTIFICATION PERMISSION
  // =========================================================

  const checkNotificationPermission =
    async () => {
      try {
        const permission =
          await LocalNotifications.checkPermissions();

        console.log(
          "Current notification permission:",
          permission
        );

        if (
          permission.display !==
          "granted"
        ) {
          const result =
            await LocalNotifications.requestPermissions();

          console.log(
            "Requested notification permission:",
            result
          );

          if (
            result.display !==
            "granted"
          ) {
            alert(
              "Dovio does not have notification permission. Please allow notifications in Android Settings."
            );

            return false;
          }
        }

        return true;
      } catch (error) {
        console.error(
          "Notification permission error:",
          error
        );

        alert(
          "Could not get notification permission."
        );

        return false;
      }
    };

  // =========================================================
  // SNOOZE
  // =========================================================

  const snoozeReminder = async (
    taskText,
    minutes
  ) => {
    const allowed =
      await checkNotificationPermission();

    if (!allowed) {
      return;
    }

    try {
      const notificationId =
        Math.floor(
          Math.random() *
            2000000000
        ) + 1;

      const snoozeDate =
        new Date(
          Date.now() +
            minutes *
              60 *
              1000
        );

      await LocalNotifications.schedule(
        {
          notifications: [
            {
              id: notificationId,

              title:
                "Dovio Reminder 🔔",

              body: taskText,

              actionTypeId:
                "DOVIO_SNOOZE",

              extra: {
                taskText:
                  taskText,
              },

              schedule: {
                at: snoozeDate,
                allowWhileIdle:
                  true,
              },
            },
          ],
        }
      );

      console.log(
        `Snoozed for ${minutes} minutes`
      );
    } catch (error) {
      console.error(
        "Snooze scheduling error:",
        error
      );

      alert(
        "Could not snooze the reminder."
      );
    }
  };

  // =========================================================
  // SCHEDULE NOTIFICATION
  // =========================================================

  const scheduleNotification =
    async (
      taskData
    ) => {
      const [
        year,
        month,
        day,
      ] = taskData.dueDate
        .split("-")
        .map(Number);

      const [
        hours,
        minutes,
      ] = taskData.reminder
        .split(":")
        .map(Number);

      const reminderDate =
        new Date(
          year,
          month - 1,
          day,
          hours,
          minutes,
          0,
          0
        );

      if (
        reminderDate <=
        new Date()
      ) {
        throw new Error(
          "Please select a future reminder time."
        );
      }

      await LocalNotifications.schedule(
        {
          notifications: [
            {
              id: taskData.id,

              title:
                "Dovio Reminder 🔔",

              body: taskData.text,

              actionTypeId:
                "DOVIO_SNOOZE",

              extra: {
                taskText:
                  taskData.text,
              },

              schedule: {
                at: reminderDate,

                allowWhileIdle:
                  true,

                repeats:
                  taskData.repeat !==
                  "none",

                every:
                  taskData.repeat ===
                  "daily"
                    ? "day"
                    : taskData.repeat ===
                      "weekly"
                    ? "week"
                    : taskData.repeat ===
                      "monthly"
                    ? "month"
                    : undefined,
              },
            },
          ],
        }
      );
    };

  // =========================================================
  // CANCEL NOTIFICATION
  // =========================================================

  const cancelNotification =
    async (id) => {
      try {
        await LocalNotifications.cancel(
          {
            notifications: [
              {
                id: id,
              },
            ],
          }
        );
      } catch (error) {
        console.log(
          "Notification cancel error:",
          error
        );
      }
    };

  // =========================================================
  // TODAY
  // =========================================================

  const selectToday = () => {
    setDueDate(getToday());
  };

  // =========================================================
  // TOMORROW
  // =========================================================

  const selectTomorrow = () => {
    setDueDate(
      getTomorrow()
    );
  };

  // =========================================================
  // ADD TASK
  // =========================================================

  const addTask = async () => {
    if (
      task.trim() === ""
    ) {
      return;
    }

    const allowed =
      await checkNotificationPermission();

    if (!allowed) {
      return;
    }

    const newTask = {
      id: Math.floor(
        Date.now() / 1000
      ),

      text: task.trim(),

      completed: false,

      priority: priority,

      category: category,

      dueDate: dueDate,

      reminder: reminder,

      repeat: repeat,

      color: "#8b5cf6",
    };

    try {
      await scheduleNotification(
        newTask
      );

      setTasks(
        (previousTasks) => [
          ...previousTasks,
          newTask,
        ]
      );

      setTask("");

      setRepeat("none");

      setDueDate(
        getToday()
      );

      setReminder(
        new Date()
          .toTimeString()
          .slice(0, 5)
      );

      setShowAddTask(false);

      console.log(
        "Task and reminder created."
      );
    } catch (error) {
      console.error(
        "Reminder scheduling error:",
        error
      );

      alert(
        error.message ||
          "Could not schedule the reminder."
      );
    }
  };

  // =========================================================
  // COMPLETE TASK
  // =========================================================

  const completeTask = async (
    id
  ) => {
    // Cancel its reminder
    await cancelNotification(id);

    // Remove from active list
    setTasks(
      (previousTasks) =>
        previousTasks.filter(
          (item) =>
            item.id !== id
        )
    );
  };

  // =========================================================
  // DELETE TASK
  // =========================================================

  const deleteTask = async (
    id
  ) => {
    await cancelNotification(id);

    setTasks(
      (previousTasks) =>
        previousTasks.filter(
          (item) =>
            item.id !== id
        )
    );

    setOpenMenuId(null);
  };

  // =========================================================
  // START EDITING
  // =========================================================

  const startEditTask = (
    taskItem
  ) => {
    setEditingTask({
      ...taskItem,
    });

    setOpenMenuId(null);
  };

  // =========================================================
  // SAVE EDITED TASK
  // =========================================================

  const saveEditedTask =
    async () => {
      if (
        !editingTask ||
        editingTask.text.trim() ===
          ""
      ) {
        return;
      }

      const allowed =
        await checkNotificationPermission();

      if (!allowed) {
        return;
      }

      try {
        // Cancel old reminder
        await cancelNotification(
          editingTask.id
        );

        // Schedule new reminder
        await scheduleNotification(
          editingTask
        );

        // Update task
        setTasks(
          (previousTasks) =>
            previousTasks.map(
              (item) =>
                item.id ===
                editingTask.id
                  ? editingTask
                  : item
            )
        );

        setEditingTask(null);

        console.log(
          "Task edited and reminder rescheduled."
        );
      } catch (error) {
        console.error(
          "Edit reminder error:",
          error
        );

        alert(
          error.message ||
            "Could not update reminder."
        );
      }
    };

  // =========================================================
  // FILTER SEARCH
  // =========================================================

  const filteredTasks = tasks;

  // =========================================================
  // DISPLAY DATE
  // =========================================================

  const formatDisplayDate =
    (dateString) => {
      const date =
        new Date(
          dateString +
            "T00:00:00"
        );

      const today =
        new Date();

      const tomorrow =
        new Date();

      tomorrow.setDate(
        tomorrow.getDate() +
          1
      );

      if (
        dateString ===
        formatDate(today)
      ) {
        return "Today";
      }

      if (
        dateString ===
        formatDate(tomorrow)
      ) {
        return "Tomorrow";
      }

      return date.toLocaleDateString(
        undefined,
        {
          month: "short",
          day: "numeric",
          year: "numeric",
        }
      );
    };

  // =========================================================
  // UI
  // =========================================================

  return (
    <div
      className={`container ${
        darkMode
          ? "dark"
          : ""
      }`}
    >

      {/* HEADER */}

      <div className="header">
        <h1>Dovio</h1>

        <button
          className="dark-mode-button"
          onClick={() =>
            setDarkMode(
              !darkMode
            )
          }
        >
          {darkMode
            ? "☀️"
            : "🌙"}
        </button>
      </div>

      {/* ADD TASK BUTTON */}

      {!showAddTask && (
        <button
          className="add-task-main-button"
          onClick={() =>
            setShowAddTask(true)
          }
        >
          + Add Task
        </button>
      )}

      {/* ADD TASK PANEL */}

      {showAddTask && (
<div className="add-task-panel">

  <input
    className="task-input"
    value={task}
    onChange={(e) =>
      setTask(e.target.value)
    }
    placeholder="What do you need to do?"
    autoFocus
  />

  <div className="task-options-row">

    {/* DATE OPTIONS */}

    <div className="task-options">

      {/* TODAY */}
      <button
        type="button"
        onClick={() => {
          const today = getToday();

          setDueDate(today);
          setSelectedQuickDate("today");
          setCalendarMonth(new Date());
          setShowDateTimePopup(true);
        }}
        className={
          dueDate === getToday()
            ? "selected-option"
            : ""
        }
      >
        <span>Today</span>

        {dueDate === getToday() && (
          <span className="time-icon">🕐</span>
        )}
      </button>


      {/* TOMORROW */}
      <button
        type="button"
        onClick={() => {
          const tomorrow = getTomorrow();

          setDueDate(tomorrow);
          setSelectedQuickDate("tomorrow");

          const tomorrowDate = new Date();

          tomorrowDate.setDate(
            tomorrowDate.getDate() + 1
          );

          setCalendarMonth(tomorrowDate);
          setShowDateTimePopup(true);
        }}
        className={
          dueDate === getTomorrow()
            ? "selected-option"
            : ""
        }
      >
        <span>Tomorrow</span>

        {dueDate === getTomorrow() && (
          <span className="time-icon">🕐</span>
        )}
      </button>


      {/* CUSTOM DATE */}
      <button
        type="button"
        onClick={() => {
          setSelectedQuickDate("custom");
          setShowDateTimePopup(true);
        }}
        className={
          dueDate !== getToday() &&
          dueDate !== getTomorrow()
            ? "selected-option"
            : ""
        }
      >
        🕐
      </button>

    </div>


    {/* ACTION BUTTONS */}

    <div className="add-task-actions">

      <button onClick={addTask}>
        Add Task
      </button>

      <button
        className="cancel-button"
        onClick={() =>
          setShowAddTask(false)
        }
      >
        Cancel
      </button>

    </div>

  </div>

</div>
      )}

      
      
      {/* TASK LIST */}

      <div className="task-list">

        {filteredTasks.length ===
          0 && (
          <div className="empty-state">
            <div className="empty-icon">
              ✓
            </div>

            <h3>
              No tasks yet
            </h3>

            <p>
              Add your first task
              to get started.
            </p>
          </div>
        )}

        {filteredTasks.map(
          (taskItem) => (
            <div
              className="task-card"
              key={
                taskItem.id
              }
            >

              

              {/* TASK CONTENT */}

              <div className="task-content">

                <div className="task-title">
                  {/* CHECKMARK */}
                    <button
                      className="task-check"
                      onClick={() =>
                        completeTask(
                          taskItem.id
                        )
                      }
                      title="Complete task"
                    >
                      ✓
                    </button>
                  {
                    taskItem.text
                  }
                  <div className="task-info">

                  <span>
                    📅{" "}
                    {formatDisplayDate(
                      taskItem.dueDate
                    )}
                  </span>

                  <span>
                    ⏰{" "}
                    {
                      taskItem.reminder
                    }
                  </span>

                  {taskItem.repeat !==
                    "none" && (
                    <span>
                      🔁{" "}
                      {
                        taskItem.repeat
                      }
                    </span>
                  )}

                </div>
                </div>

                

              </div>

              {/* THREE DOTS */}

              <div className="task-menu-wrapper">

                <button
                  className="dots-button"
                  onClick={() =>
                    setOpenMenuId(
                      openMenuId ===
                        taskItem.id
                        ? null
                        : taskItem.id
                    )
                  }
                >
                  ⋮
                </button>

                {openMenuId ===
                  taskItem.id && (
                  <div className="task-menu">

                    <button
                      onClick={() =>
                        startEditTask(
                          taskItem
                        )
                      }
                    >
                      ✏️ Edit
                    </button>

                    <button
                      onClick={() =>
                        deleteTask(
                          taskItem.id
                        )
                      }
                    >
                      🗑️ Delete
                    </button>

                  </div>
                )}

              </div>

            </div>
          )
        )}

      </div>



      {/* ===================================================
          DATE/TIME POPUP
      =================================================== */}

        {/* ===================================================
    DATE / TIME / REPEAT POPUP
=================================================== */}



{showDateTimePopup && (
  <div className="calendar-overlay">

    <div className="calendar-modal">

      {/* HEADER */}

      <div className="calendar-header">

        <button
          className="calendar-nav-button"
          onClick={() =>
            changeCalendarMonth(-1)
          }
        >
          ‹
        </button>

        <h3>
          {getMonthName(
            calendarMonth
          )}
        </h3>

        <button
          className="calendar-nav-button"
          onClick={() =>
            changeCalendarMonth(1)
          }
        >
          ›
        </button>

      </div>


      {/* WEEK DAYS */}

      <div className="calendar-weekdays">

        <span>Sun</span>
        <span>Mon</span>
        <span>Tue</span>
        <span>Wed</span>
        <span>Thu</span>
        <span>Fri</span>
        <span>Sat</span>

      </div>


      {/* CALENDAR */}

      <div className="calendar-grid">

        {getCalendarDays(
          calendarMonth
        ).map((day, index) => {

          if (!day) {
            return (
              <div
                key={index}
                className="calendar-empty"
              />
            );
          }

          const year =
            calendarMonth.getFullYear();

          const month =
            String(
              calendarMonth.getMonth() + 1
            ).padStart(2, "0");

          const dayString =
            String(day).padStart(2, "0");

          const dateString =
            `${year}-${month}-${dayString}`;

          const isSelected =
            dueDate === dateString;

          const isToday =
            dateString === getToday();

          return (
            <button
              key={dateString}
              className={`
                calendar-day
                ${isSelected ? "selected-day" : ""}
                ${isToday ? "today-day" : ""}
              `}
              onClick={() =>
                selectCalendarDate(day)
              }
            >
              {day}
            </button>
          );
        })}

      </div>


      {/* SELECTED DATE */}

      <div className="calendar-selected-date">
        📅 {formatDisplayDate(dueDate)}
      </div>


      {/* TIME */}

      <div className="calendar-time-row">

        <span>🕐</span>

        <input
          type="time"
          value={reminder}
          onChange={(e) =>
            setReminder(
              e.target.value
            )
          }
        />

      </div>


      {/* REPEAT */}

      <select
        className="calendar-repeat"
        value={repeat}
        onChange={(e) =>
          setRepeat(e.target.value)
        }
      >
        <option value="none">
          No repeat
        </option>

        <option value="daily">
          🔁 Every day
        </option>

        <option value="weekly">
          📅 Every week
        </option>

        <option value="monthly">
          🗓️ Every month
        </option>

      </select>


      {/* DONE */}

      <button
        className="calendar-done"
        onClick={() =>
          setShowDateTimePopup(false)
        }
      >
        Done
      </button>

    </div>

  </div>
)}
     

     {/* ===================================================
    EDIT TASK POPUP
=================================================== */}

{editingTask && (
  <div className="calendar-overlay">

    <div className="calendar-modal edit-task-modal">

      {/* HEADER */}

      <div className="calendar-header">

        <h3>Edit Task</h3>

        <button
          className="calendar-nav-button"
          onClick={() =>
            setEditingTask(null)
          }
        >
          ✕
        </button>

      </div>


      {/* TASK */}

      <input
        className="edit-task-input"
        type="text"
        value={editingTask.text}
        onChange={(e) =>
          setEditingTask({
            ...editingTask,
            text: e.target.value,
          })
        }
        placeholder="Task name"
        autoFocus
      />


      {/* DATE */}

      <button
        className="edit-date-button"
        onClick={() => {
          const selectedDate = new Date(
            editingTask.dueDate + "T00:00:00"
          );

          setCalendarMonth(selectedDate);
        }}
      >
        📅{" "}
        {formatDisplayDate(
          editingTask.dueDate
        )}
      </button>


      {/* DATE INPUT */}

      <input
        className="edit-date-input"
        type="date"
        value={editingTask.dueDate}
        onChange={(e) =>
          setEditingTask({
            ...editingTask,
            dueDate: e.target.value,
          })
        }
      />


      {/* TIME */}

      <div className="edit-time-row">

        <span>🕐</span>

        <input
          type="time"
          value={editingTask.reminder}
          onChange={(e) =>
            setEditingTask({
              ...editingTask,
              reminder: e.target.value,
            })
          }
        />

      </div>


      {/* REPEAT */}

      <select
        className="calendar-repeat"
        value={editingTask.repeat}
        onChange={(e) =>
          setEditingTask({
            ...editingTask,
            repeat: e.target.value,
          })
        }
      >
        <option value="none">
          No repeat
        </option>

        <option value="daily">
          🔁 Every day
        </option>

        <option value="weekly">
          📅 Every week
        </option>

        <option value="monthly">
          🗓️ Every month
        </option>
      </select>


      {/* ACTIONS */}

      <div className="edit-task-actions">

        <button
          className="edit-save-button"
          onClick={saveEditedTask}
        >
          Save Changes
        </button>

        <button
          className="edit-cancel-button"
          onClick={() =>
            setEditingTask(null)
          }
        >
          Cancel
        </button>

      </div>

    </div>

  </div>
)}

   
     

    </div>
  );
}

export default App;