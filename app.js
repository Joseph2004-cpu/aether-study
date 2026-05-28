/* ==========================================================================
   AetherStudy Logic Engine
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  
  // ==========================================================================
  // 1. STATE & STORAGE MANAGEMENT
  // ==========================================================================
  
  const DEFAULT_STATE = {
    subjects: [
      { id: 'sub-math', name: 'Mathematics', color: '#a855f7', icon: 'calculator' },
      { id: 'sub-cs', name: 'Computer Science', color: '#06b6d4', icon: 'code' },
      { id: 'sub-chem', name: 'Chemistry', color: '#10b981', icon: 'microscope' }
    ],
    tasks: [
      {
        id: 'task-1',
        subjectId: 'sub-math',
        title: 'Complete Calculus III Problem Set 4',
        description: 'Solve triple integration problems and green\'s theorem exercises.',
        status: 'todo',
        priority: 'High',
        estimatedPomodoros: 4,
        completedPomodoros: 1,
        dueDate: new Date(Date.now() + 86400000 * 2).toISOString().split('T')[0] // 2 days from now
      },
      {
        id: 'task-2',
        subjectId: 'sub-cs',
        title: 'Draft responsive grid UI layout',
        description: 'Design and write custom CSS variables for dashboard modules.',
        status: 'inprogress',
        priority: 'Medium',
        estimatedPomodoros: 2,
        completedPomodoros: 0,
        dueDate: new Date().toISOString().split('T')[0] // Today
      },
      {
        id: 'task-3',
        subjectId: 'sub-chem',
        title: 'Read Organic Chemistry Chapter 8',
        description: 'Take notes on elimination reactions mechanism.',
        status: 'done',
        priority: 'Low',
        estimatedPomodoros: 3,
        completedPomodoros: 3,
        dueDate: new Date(Date.now() - 86400000).toISOString().split('T')[0] // Yesterday
      }
    ],
    logs: [
      { id: 'log-1', taskId: 'task-3', subjectId: 'sub-chem', duration: 25, timestamp: new Date(Date.now() - 86400000).toISOString() },
      { id: 'log-2', taskId: 'task-3', subjectId: 'sub-chem', duration: 25, timestamp: new Date(Date.now() - 86400000).toISOString() },
      { id: 'log-3', taskId: 'task-3', subjectId: 'sub-chem', duration: 25, timestamp: new Date(Date.now() - 86400000).toISOString() },
      { id: 'log-4', taskId: 'task-1', subjectId: 'sub-math', duration: 25, timestamp: new Date(Date.now()).toISOString() }
    ],
    settings: {
      focusDuration: 25,
      shortBreak: 5,
      longBreak: 15,
      longInterval: 4,
      dailyTarget: 120,
      alertSound: 'digital-bell'
    },
    streak: {
      count: 1,
      lastActiveDate: new Date().toISOString().split('T')[0]
    }
  };

  let state = {};

  // Load state from LocalStorage or initialize with defaults
  function loadState() {
    const saved = localStorage.getItem('aetherstudy_state');
    if (saved) {
      try {
        state = JSON.parse(saved);
        // Fallback checks for structural migrations
        if (!state.subjects) state.subjects = DEFAULT_STATE.subjects;
        if (!state.tasks) state.tasks = DEFAULT_STATE.tasks;
        if (!state.logs) state.logs = DEFAULT_STATE.logs;
        if (!state.settings) state.settings = DEFAULT_STATE.settings;
        if (!state.streak) state.streak = DEFAULT_STATE.streak;
      } catch (e) {
        console.error('Error loading state, restoring defaults', e);
        state = JSON.parse(JSON.stringify(DEFAULT_STATE));
      }
    } else {
      state = JSON.parse(JSON.stringify(DEFAULT_STATE));
      saveState();
    }
    verifyStreak();
  }

  function saveState() {
    localStorage.setItem('aetherstudy_state', JSON.stringify(state));
  }

  // Check and update student streaks
  function verifyStreak() {
    if (!state.streak || !state.streak.lastActiveDate) {
      state.streak = { count: 0, lastActiveDate: null };
      return;
    }
    const todayStr = new Date().toISOString().split('T')[0];
    const lastActiveStr = state.streak.lastActiveDate;

    if (todayStr === lastActiveStr) {
      return; // Already active today
    }

    const todayDate = new Date(todayStr);
    const lastActiveDate = new Date(lastActiveStr);
    const diffTime = Math.abs(todayDate - lastActiveDate);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays > 1) {
      // Streak broken
      state.streak.count = 0;
      saveState();
    }
  }

  function recordStreakActivity() {
    const todayStr = new Date().toISOString().split('T')[0];
    const lastActiveStr = state.streak.lastActiveDate;

    if (todayStr !== lastActiveStr) {
      const todayDate = new Date(todayStr);
      const lastActiveDate = lastActiveStr ? new Date(lastActiveStr) : null;
      
      if (lastActiveDate) {
        const diffTime = Math.abs(todayDate - lastActiveDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        if (diffDays === 1) {
          state.streak.count += 1;
        } else {
          state.streak.count = 1;
        }
      } else {
        state.streak.count = 1;
      }
      state.streak.lastActiveDate = todayStr;
      saveState();
      updateDashboardUI();
    }
  }

  // ==========================================================================
  // 2. SPA ROUTING (VIEW MANAGEMENT)
  // ==========================================================================
  
  const navBtns = document.querySelectorAll('.nav-btn, .bottom-nav-btn');
  const sections = document.querySelectorAll('.content-section');

  navBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.getAttribute('data-target');
      
      // Update navigation active states
      navBtns.forEach(b => {
        if (b.getAttribute('data-target') === targetId) {
          b.classList.add('active');
        } else {
          b.classList.remove('active');
        }
      });

      // Switch Visible Section with a smooth transition
      sections.forEach(section => {
        if (section.id === targetId) {
          section.classList.add('active');
          // Trigger layout refreshes for ChartJS canvas elements when view changes
          if (targetId === 'analytics-section') {
            renderCharts();
          }
        } else {
          section.classList.remove('active');
        }
      });
    });
  });

  // Simple shortcut triggers
  document.getElementById('dashboard-view-all-tasks').addEventListener('click', () => {
    document.getElementById('nav-tasks').click();
  });

  // Initialize page date
  const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
  document.getElementById('current-date-badge').innerText = new Date().toLocaleDateString('en-US', options);

  // ==========================================================================
  // 3. SOUND SYNTHESISER (WEB AUDIO API)
  // ==========================================================================
  
  function playAlertChime(chimeType = null) {
    const type = chimeType || state.settings.alertSound;
    if (type === 'none') return;

    // Create browser audio context
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    const ctx = new AudioContext();

    if (type === 'digital-bell') {
      // High-pitched bell synth chime
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();
      
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, ctx.currentTime); // A5 note
      osc.frequency.exponentialRampToValueAtTime(1760, ctx.currentTime + 0.1); // Harmony sweep
      
      gainNode.gain.setValueAtTime(0.3, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
      
      osc.connect(gainNode);
      gainNode.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.2);
    } 
    else if (type === 'soft-chime') {
      // Soothing ambient chime
      const now = ctx.currentTime;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(523.25, now); // C5
      
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(659.25, now); // E5

      gainNode.gain.setValueAtTime(0.2, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 2.0);

      osc1.connect(gainNode);
      osc2.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc1.start();
      osc2.start();
      osc1.stop(now + 2.0);
      osc2.stop(now + 2.0);
    } 
    else if (type === 'retro-synth') {
      // 8-bit retro sound effect
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(220, now);
      osc.frequency.setValueAtTime(440, now + 0.1);
      osc.frequency.setValueAtTime(880, now + 0.2);

      gainNode.gain.setValueAtTime(0.15, now);
      gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.6);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start();
      osc.stop(now + 0.6);
    }
  }

  // ==========================================================================
  // 4. POMODORO TIMER ENGINE
  // ==========================================================================
  
  let timerIntervalId = null;
  let isTimerRunning = false;
  let timerMode = 'focus'; // 'focus', 'short', 'long'
  let secondsRemaining = 25 * 60;
  let focusBlockCounter = 0;
  
  // Background-drift-handling parameters
  let timerEndTimeStamp = null;

  const clockDisplay = document.getElementById('timer-clock-display');
  const timerStatusText = document.getElementById('timer-status-text');
  const timerProgressRing = document.getElementById('timer-progress-ring');
  const playBtn = document.getElementById('timer-play-btn');
  const playIcon = document.getElementById('timer-play-icon');
  const skipBtn = document.getElementById('timer-skip-btn');
  const resetBtn = document.getElementById('timer-reset-btn');
  const activeTaskSelect = document.getElementById('timer-task-select');

  // Config settings sync helper
  function syncTimerDurations() {
    if (isTimerRunning) return;
    if (timerMode === 'focus') {
      secondsRemaining = state.settings.focusDuration * 60;
    } else if (timerMode === 'short') {
      secondsRemaining = state.settings.shortBreak * 60;
    } else if (timerMode === 'long') {
      secondsRemaining = state.settings.longBreak * 60;
    }
    updateTimerDisplay();
  }

  function updateTimerDisplay() {
    const mins = Math.floor(secondsRemaining / 60);
    const secs = secondsRemaining % 60;
    const timeFormatted = `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    clockDisplay.innerText = timeFormatted;
    
    // Tab title update
    let modeText = timerMode === 'focus' ? 'Focus!' : 'Break Time';
    document.title = isTimerRunning ? `(${timeFormatted}) ${modeText} | AetherStudy` : 'AetherStudy | Student Study Planner';

    // SVG Ring update
    let totalSeconds = 25 * 60;
    if (timerMode === 'focus') totalSeconds = state.settings.focusDuration * 60;
    else if (timerMode === 'short') totalSeconds = state.settings.shortBreak * 60;
    else if (timerMode === 'long') totalSeconds = state.settings.longBreak * 60;

    const circumference = 553; // 2 * pi * r
    const offset = circumference - (secondsRemaining / totalSeconds) * circumference;
    timerProgressRing.style.strokeDashoffset = offset;

    // Apply color accents depending on active state
    if (timerMode === 'focus') {
      timerProgressRing.style.stroke = 'var(--color-primary)';
      timerStatusText.innerText = isTimerRunning ? 'STAY FOCUSED' : 'READY TO FOCUS';
      timerStatusText.style.color = 'var(--color-primary)';
    } else {
      timerProgressRing.style.stroke = 'var(--color-secondary)';
      timerStatusText.innerText = 'TAKE A BREAK';
      timerStatusText.style.color = 'var(--color-secondary)';
    }
  }

  function toggleTimer() {
    if (isTimerRunning) {
      pauseTimer();
    } else {
      startTimer();
    }
  }

  function startTimer() {
    if (isTimerRunning) return;
    isTimerRunning = true;
    
    // Calculate precise target timestamp to avoid browser background timer throttling
    timerEndTimeStamp = Date.now() + secondsRemaining * 1000;
    
    timerIntervalId = setInterval(() => {
      const now = Date.now();
      secondsRemaining = Math.max(0, Math.round((timerEndTimeStamp - now) / 1000));
      
      if (secondsRemaining <= 0) {
        completeTimerSession();
      } else {
        updateTimerDisplay();
      }
    }, 100); // Poll fast for smooth visual responsiveness

    playIcon.setAttribute('data-lucide', 'pause');
    lucide.createIcons();
    playBtn.classList.add('active');
  }

  function pauseTimer() {
    if (!isTimerRunning) return;
    isTimerRunning = false;
    clearInterval(timerIntervalId);
    timerIntervalId = null;

    playIcon.setAttribute('data-lucide', 'play');
    lucide.createIcons();
    playBtn.classList.remove('active');
    updateTimerDisplay();
  }

  function resetTimer() {
    pauseTimer();
    syncTimerDurations();
  }

  function skipTimer() {
    pauseTimer();
    transitionTimerMode(true); // skips state forward
  }

  function transitionTimerMode(wasSkipped = false) {
    if (timerMode === 'focus') {
      focusBlockCounter++;
      
      if (!wasSkipped) {
        // Record completed session
        recordCompletedSession();
      }

      if (focusBlockCounter >= state.settings.longInterval) {
        focusBlockCounter = 0;
        setMode('long');
      } else {
        setMode('short');
      }
    } else {
      setMode('focus');
    }
  }

  function setMode(mode) {
    timerMode = mode;
    
    // Update visual active classes
    document.querySelectorAll('.timer-mode-btn').forEach(btn => {
      if (btn.getAttribute('data-mode') === mode) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });

    syncTimerDurations();
  }

  // Handle a finished Pomodoro Focus period
  function recordCompletedSession() {
    const focusMinutes = state.settings.focusDuration;
    const activeTaskId = activeTaskSelect.value;
    
    let taskName = 'General Focus Session';
    let subjectId = 'none';

    if (activeTaskId !== 'none') {
      const taskIndex = state.tasks.findIndex(t => t.id === activeTaskId);
      if (taskIndex !== -1) {
        state.tasks[taskIndex].completedPomodoros += 1;
        taskName = state.tasks[taskIndex].title;
        subjectId = state.tasks[taskIndex].subjectId;
        
        // Auto-mark to "In Progress" if it was "Todo"
        if (state.tasks[taskIndex].status === 'todo') {
          state.tasks[taskIndex].status = 'inprogress';
        }
      }
    }

    // Append to study log
    const newLog = {
      id: 'log-' + Date.now(),
      taskId: activeTaskId,
      subjectId: subjectId,
      duration: focusMinutes,
      timestamp: new Date().toISOString()
    };
    state.logs.push(newLog);
    
    // Save, award streak increments, and notify
    recordStreakActivity();
    saveState();
    
    // Trigger progress updates
    updateDashboardUI();
    renderTasksList();
    renderSubjectsList();
    
    // Celebrate complete session with tiny burst
    if (window.confetti) {
      window.confetti({
        particleCount: 80,
        spread: 60,
        origin: { y: 0.8 },
        colors: ['#8b5cf6', '#06b6d4', '#10b981']
      });
    }
  }

  function completeTimerSession() {
    pauseTimer();
    playAlertChime();
    
    // Switch state and trigger modal warnings/visual cards
    const originalMode = timerMode;
    transitionTimerMode(false);
    
    // Alert system notifications
    if (Notification.permission === 'granted') {
      const title = originalMode === 'focus' ? 'Study Block Completed!' : 'Break over!';
      const body = originalMode === 'focus' ? 'Great focus. Time for a well-deserved break.' : 'Time to dive back into focus mode.';
      new Notification(title, { body, icon: 'favicon.ico' });
    }
  }

  // Mode button interactions
  document.querySelectorAll('.timer-mode-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const selected = btn.getAttribute('data-mode');
      if (timerMode !== selected) {
        if (isTimerRunning) {
          if (confirm('An active session is running. Would you like to abandon it and change modes?')) {
            pauseTimer();
            setMode(selected);
          }
        } else {
          setMode(selected);
        }
      }
    });
  });

  playBtn.addEventListener('click', toggleTimer);
  resetBtn.addEventListener('click', resetTimer);
  skipBtn.addEventListener('click', skipTimer);

  // Ask for permission for system level notifications
  if (window.Notification && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  // Quick focus button from dashboard
  document.getElementById('quick-start-btn').addEventListener('click', () => {
    const nextTaskVal = document.getElementById('quick-start-btn').dataset.taskId;
    if (nextTaskVal) {
      activeTaskSelect.value = nextTaskVal;
    } else {
      activeTaskSelect.value = 'none';
    }
    document.getElementById('nav-timer').click();
    startTimer();
  });

  // ==========================================================================
  // 5. SUBJECTS CRUD & MODAL HANDLERS
  // ==========================================================================
  
  const subjectModal = document.getElementById('subject-modal');
  const openSubjectModalBtn = document.getElementById('open-subject-modal-btn');
  const closeSubjectModal = document.getElementById('close-subject-modal');
  const cancelSubjectModal = document.getElementById('cancel-subject-modal');
  const subjectForm = document.getElementById('subject-form');
  const subjectColorDots = document.querySelectorAll('.color-picker-dot');
  const subjectIconBtns = document.querySelectorAll('.icon-picker-btn');
  const plannerSubjectsList = document.getElementById('planner-subjects-list');

  let selectedSubjectColor = '#a855f7';
  let selectedSubjectIcon = 'book';

  // Toggle color choices
  subjectColorDots.forEach(dot => {
    dot.addEventListener('click', () => {
      subjectColorDots.forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      selectedSubjectColor = dot.getAttribute('data-color');
    });
  });

  // Toggle icon choices
  subjectIconBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      subjectIconBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      selectedSubjectIcon = btn.getAttribute('data-icon');
    });
  });

  function openSubjectModal(editId = null) {
    subjectForm.reset();
    document.getElementById('modal-subject-id').value = editId || '';
    
    if (editId) {
      document.getElementById('subject-modal-title').innerText = 'Modify Subject';
      document.getElementById('save-subject-btn').innerText = 'Save Changes';
      
      const subject = state.subjects.find(s => s.id === editId);
      if (subject) {
        document.getElementById('subject-name').value = subject.name;
        selectedSubjectColor = subject.color;
        selectedSubjectIcon = subject.icon;
        
        // Sync active state in modal grids
        subjectColorDots.forEach(d => {
          if (d.getAttribute('data-color') === subject.color) d.classList.add('active');
          else d.classList.remove('active');
        });
        subjectIconBtns.forEach(b => {
          if (b.getAttribute('data-icon') === subject.icon) b.classList.add('active');
          else b.classList.remove('active');
        });
      }
    } else {
      document.getElementById('subject-modal-title').innerText = 'Create New Subject';
      document.getElementById('save-subject-btn').innerText = 'Create Subject';
      
      // Select defaults
      subjectColorDots[0].click();
      subjectIconBtns[0].click();
    }
    
    subjectModal.classList.add('open');
  }

  function closeSubjectForm() {
    subjectModal.classList.remove('open');
  }

  openSubjectModalBtn.addEventListener('click', () => openSubjectModal());
  closeSubjectModal.addEventListener('click', closeSubjectForm);
  cancelSubjectModal.addEventListener('click', closeSubjectForm);

  subjectForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('subject-name').value.trim();
    const subjectId = document.getElementById('modal-subject-id').value;

    if (!name) return;

    if (subjectId) {
      // Edit
      const index = state.subjects.findIndex(s => s.id === subjectId);
      if (index !== -1) {
        state.subjects[index].name = name;
        state.subjects[index].color = selectedSubjectColor;
        state.subjects[index].icon = selectedSubjectIcon;
      }
    } else {
      // Create new
      const newSubject = {
        id: 'sub-' + Date.now(),
        name: name,
        color: selectedSubjectColor,
        icon: selectedSubjectIcon
      };
      state.subjects.push(newSubject);
    }

    saveState();
    closeSubjectForm();
    renderSubjectsList();
    renderTasksList();
    populateSubjectDropdowns();
    updateDashboardUI();
  });

  function deleteSubject(id) {
    if (confirm('Are you sure you want to delete this subject? All associated tasks will lose their subject.')) {
      state.subjects = state.subjects.filter(s => s.id !== id);
      
      // Update linked tasks
      state.tasks = state.tasks.map(t => {
        if (t.subjectId === id) {
          t.subjectId = 'none';
        }
        return t;
      });

      // Update logs
      state.logs = state.logs.map(l => {
        if (l.subjectId === id) l.subjectId = 'none';
        return l;
      });

      saveState();
      renderSubjectsList();
      renderTasksList();
      populateSubjectDropdowns();
      updateDashboardUI();
    }
  }

  function renderSubjectsList() {
    plannerSubjectsList.innerHTML = '';
    document.getElementById('subjects-count-badge').innerText = state.subjects.length;

    if (state.subjects.length === 0) {
      plannerSubjectsList.innerHTML = `
        <div class="empty-state">
          <p>No subjects added. Categorize your assignments by creating subjects first!</p>
        </div>`;
      return;
    }

    state.subjects.forEach(subject => {
      const subjectItem = document.createElement('div');
      subjectItem.className = 'subject-item';
      subjectItem.innerHTML = `
        <div class="subject-info">
          <span class="subject-dot" style="background-color: ${subject.color}"></span>
          <span class="subject-name-text">${subject.name}</span>
        </div>
        <div class="subject-actions">
          <button class="btn-icon-only edit-subject-btn" data-id="${subject.id}" title="Edit Subject">
            <i data-lucide="edit-3"></i>
          </button>
          <button class="btn-icon-only delete delete-subject-btn" data-id="${subject.id}" title="Delete Subject">
            <i data-lucide="trash-2"></i>
          </button>
        </div>
      `;

      // Attach event listeners
      subjectItem.querySelector('.edit-subject-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        openSubjectModal(subject.id);
      });
      subjectItem.querySelector('.delete-subject-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        deleteSubject(subject.id);
      });

      plannerSubjectsList.appendChild(subjectItem);
    });

    lucide.createIcons();
  }

  // ==========================================================================
  // 6. TASKS CRUD & DETAILS HANDLERS
  // ==========================================================================
  
  const taskModal = document.getElementById('task-modal');
  const openTaskModalBtn = document.getElementById('open-task-modal-btn');
  const closeTaskModal = document.getElementById('close-task-modal');
  const cancelTaskModal = document.getElementById('cancel-task-modal');
  const taskForm = document.getElementById('task-form');
  const plannerTasksList = document.getElementById('planner-tasks-list');
  const taskFilterSubject = document.getElementById('task-filter-subject');
  const taskFilterStatus = document.getElementById('task-filter-status');

  function populateSubjectDropdowns() {
    const taskSubjectSelect = document.getElementById('task-subject');
    
    // 1. Task Modal Dropdown
    taskSubjectSelect.innerHTML = '';
    state.subjects.forEach(subject => {
      const opt = document.createElement('option');
      opt.value = subject.id;
      opt.innerText = subject.name;
      taskSubjectSelect.appendChild(opt);
    });

    // Add fallback option
    const optNone = document.createElement('option');
    optNone.value = 'none';
    optNone.innerText = '-- No Subject --';
    taskSubjectSelect.appendChild(optNone);

    // 2. Filter Dropdown
    const currentFilterVal = taskFilterSubject.value;
    taskFilterSubject.innerHTML = '<option value="all">All Subjects</option>';
    state.subjects.forEach(subject => {
      const opt = document.createElement('option');
      opt.value = subject.id;
      opt.innerText = subject.name;
      taskFilterSubject.appendChild(opt);
    });
    // Restore value if existed
    if ([...taskFilterSubject.options].some(o => o.value === currentFilterVal)) {
      taskFilterSubject.value = currentFilterVal;
    }

    // 3. Timer Task Selector
    syncTimerTaskSelectDropdown();
  }

  function syncTimerTaskSelectDropdown() {
    const currentTimerVal = activeTaskSelect.value;
    activeTaskSelect.innerHTML = '<option value="none">-- General Study (No Specific Task) --</option>';
    
    // Inject active incomplete tasks
    state.tasks.forEach(task => {
      if (task.status !== 'done') {
        const subject = state.subjects.find(s => s.id === task.subjectId);
        const subjectPrefix = subject ? `[${subject.name}] ` : '';
        const opt = document.createElement('option');
        opt.value = task.id;
        opt.innerText = `${subjectPrefix}${task.title} (${task.completedPomodoros}/${task.estimatedPomodoros} pomos)`;
        activeTaskSelect.appendChild(opt);
      }
    });

    if ([...activeTaskSelect.options].some(o => o.value === currentTimerVal)) {
      activeTaskSelect.value = currentTimerVal;
    } else {
      activeTaskSelect.value = 'none';
    }
  }

  function openTaskModal(editId = null) {
    if (state.subjects.length === 0 && !editId) {
      if (confirm('It\'s highly recommended to create a Subject first to organize your study. Would you like to create a Subject instead?')) {
        openSubjectModal();
        return;
      }
    }
    
    taskForm.reset();
    populateSubjectDropdowns();
    document.getElementById('modal-task-id').value = editId || '';
    
    // Set default due date to tomorrow
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    document.getElementById('task-due-date').value = tomorrow.toISOString().split('T')[0];

    if (editId) {
      document.getElementById('task-modal-title').innerText = 'Modify Task';
      document.getElementById('save-task-btn').innerText = 'Save Changes';
      
      const task = state.tasks.find(t => t.id === editId);
      if (task) {
        document.getElementById('task-title').value = task.title;
        document.getElementById('task-description').value = task.description || '';
        document.getElementById('task-subject').value = task.subjectId;
        document.getElementById('task-priority').value = task.priority;
        document.getElementById('task-est-pomodoros').value = task.estimatedPomodoros;
        document.getElementById('task-due-date').value = task.dueDate;
      }
    } else {
      document.getElementById('task-modal-title').innerText = 'Create New Task';
      document.getElementById('save-task-btn').innerText = 'Create Task';
    }

    taskModal.classList.add('open');
  }

  function closeTaskForm() {
    taskModal.classList.remove('open');
  }

  openTaskModalBtn.addEventListener('click', () => openTaskModal());
  closeTaskModal.addEventListener('click', closeTaskForm);
  cancelTaskModal.addEventListener('click', closeTaskForm);

  taskForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const title = document.getElementById('task-title').value.trim();
    const description = document.getElementById('task-description').value.trim();
    const subjectId = document.getElementById('task-subject').value;
    const priority = document.getElementById('task-priority').value;
    const estPomos = parseInt(document.getElementById('task-est-pomodoros').value) || 1;
    const dueDate = document.getElementById('task-due-date').value;
    const taskId = document.getElementById('modal-task-id').value;

    if (!title || !dueDate) return;

    if (taskId) {
      // Edit
      const index = state.tasks.findIndex(t => t.id === taskId);
      if (index !== -1) {
        state.tasks[index].title = title;
        state.tasks[index].description = description;
        state.tasks[index].subjectId = subjectId;
        state.tasks[index].priority = priority;
        state.tasks[index].estimatedPomodoros = estPomos;
        state.tasks[index].dueDate = dueDate;
      }
    } else {
      // Create new
      const newTask = {
        id: 'task-' + Date.now(),
        subjectId: subjectId,
        title: title,
        description: description,
        status: 'todo',
        priority: priority,
        estimatedPomodoros: estPomos,
        completedPomodoros: 0,
        dueDate: dueDate
      };
      state.tasks.push(newTask);
    }

    saveState();
    closeTaskForm();
    renderTasksList();
    syncTimerTaskSelectDropdown();
    updateDashboardUI();
  });

  function deleteTask(id) {
    if (confirm('Are you sure you want to delete this task?')) {
      state.tasks = state.tasks.filter(t => t.id !== id);
      
      // If deleted task is currently selected in timer, clear timer binding
      if (activeTaskSelect.value === id) {
        activeTaskSelect.value = 'none';
      }

      saveState();
      renderTasksList();
      syncTimerTaskSelectDropdown();
      updateDashboardUI();
    }
  }

  function toggleTaskStatus(id, isChecked) {
    const taskIndex = state.tasks.findIndex(t => t.id === id);
    if (taskIndex !== -1) {
      state.tasks[taskIndex].status = isChecked ? 'done' : 'todo';
      
      // Celebrate completion!
      if (isChecked && window.confetti) {
        window.confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#a855f7', '#06b6d4', '#10b981', '#f59e0b']
        });
      }

      saveState();
      renderTasksList();
      syncTimerTaskSelectDropdown();
      updateDashboardUI();
    }
  }

  function renderTasksList() {
    plannerTasksList.innerHTML = '';
    const subjectFilter = taskFilterSubject.value;
    const statusFilter = taskFilterStatus.value;

    let filtered = state.tasks;

    if (subjectFilter !== 'all') {
      filtered = filtered.filter(t => t.subjectId === subjectFilter);
    }

    if (statusFilter !== 'all') {
      if (statusFilter === 'todo') filtered = filtered.filter(t => t.status === 'todo');
      else if (statusFilter === 'inprogress') filtered = filtered.filter(t => t.status === 'inprogress');
      else if (statusFilter === 'done') filtered = filtered.filter(t => t.status === 'done');
    }

    if (filtered.length === 0) {
      plannerTasksList.innerHTML = `
        <div class="empty-state">
          <i data-lucide="check-square"></i>
          <p>No tasks fit the active filter criteria. Add a task or clear filters!</p>
        </div>`;
      lucide.createIcons();
      return;
    }

    filtered.forEach(task => {
      const subject = state.subjects.find(s => s.id === task.subjectId);
      const subjectName = subject ? subject.name : 'No Subject';
      const subjectColor = subject ? subject.color : '#6b7280';
      const isCompleted = task.status === 'done';

      // Generate Pomodoro Dot elements
      let pomoDotsHtml = '';
      for (let i = 0; i < task.estimatedPomodoros; i++) {
        const isFilled = i < task.completedPomodoros;
        pomoDotsHtml += `<span class="pomo-dot ${isFilled ? 'filled' : ''}"></span>`;
      }

      // Format Date
      const dateParts = task.dueDate.split('-');
      const formattedDate = dateParts.length === 3 ? `${dateParts[1]}/${dateParts[2]}` : task.dueDate;

      const taskCard = document.createElement('div');
      taskCard.className = `task-card ${isCompleted ? 'completed' : ''}`;
      taskCard.innerHTML = `
        <div class="task-checkbox-container">
          <input type="checkbox" class="task-checkbox toggle-task-status-btn" data-id="${task.id}" ${isCompleted ? 'checked' : ''}>
        </div>
        <div class="task-card-body">
          <div class="task-title-row">
            <h4 class="task-card-title">${task.title}</h4>
            <span class="priority-badge ${task.priority.toLowerCase()}">${task.priority}</span>
          </div>
          ${task.description ? `<p class="task-card-desc">${task.description}</p>` : ''}
          <div class="task-card-footer">
            <span class="task-subject-badge" style="background-color: ${subjectColor}1a; color: ${subjectColor}; border: 1px solid ${subjectColor}33">${subjectName}</span>
            <span class="task-meta-item" title="Due Date"><i data-lucide="calendar"></i> ${formattedDate}</span>
            <div class="task-meta-item" title="Focus sessions">
              <i data-lucide="flame"></i>
              <div class="pomodoro-dots">${pomoDotsHtml}</div>
              <span class="pomo-numbers">(${task.completedPomodoros}/${task.estimatedPomodoros})</span>
            </div>
          </div>
        </div>
        <div class="task-card-actions">
          <button class="btn-icon-only edit-task-btn" data-id="${task.id}"><i data-lucide="edit-3"></i></button>
          <button class="btn-icon-only delete delete-task-btn" data-id="${task.id}"><i data-lucide="trash-2"></i></button>
        </div>
      `;

      // Event handlers
      taskCard.querySelector('.toggle-task-status-btn').addEventListener('change', (e) => {
        toggleTaskStatus(task.id, e.target.checked);
      });
      taskCard.querySelector('.edit-task-btn').addEventListener('click', () => {
        openTaskModal(task.id);
      });
      taskCard.querySelector('.delete-task-btn').addEventListener('click', () => {
        deleteTask(task.id);
      });

      plannerTasksList.appendChild(taskCard);
    });

    lucide.createIcons();
  }

  // Filter Listeners
  taskFilterSubject.addEventListener('change', renderTasksList);
  taskFilterStatus.addEventListener('change', renderTasksList);

  // ==========================================================================
  // 7. DASHBOARD DATA BINDS
  // ==========================================================================
  
  function updateDashboardUI() {
    // 1. Streak Tracker Bind
    document.getElementById('streak-counter').innerText = `${state.streak.count} day${state.streak.count !== 1 ? 's' : ''}`;
    document.getElementById('streak-subtext').innerText = state.streak.count > 0 ? 'Keep the fire burning! 🔥' : 'Start your first focus session today!';

    // 2. Focus Time Today Calc
    const todayStr = new Date().toISOString().split('T')[0];
    const todayLogs = state.logs.filter(log => log.timestamp.split('T')[0] === todayStr);
    const todayMins = todayLogs.reduce((sum, log) => sum + log.duration, 0);
    document.getElementById('today-time').innerText = `${todayMins}m`;
    document.getElementById('weekly-time-goal').innerText = `Daily Goal: ${state.settings.dailyTarget} mins`;

    // 3. Completed Tasks Ratio
    const totalTasks = state.tasks.length;
    const completedTasks = state.tasks.filter(t => t.status === 'done').length;
    document.getElementById('tasks-stat-ratio').innerText = `${completedTasks}/${totalTasks}`;
    
    const percentage = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    document.getElementById('tasks-stat-percent').innerText = `${percentage}% success rate`;

    // 4. Next Up / Quick Focus bind
    const pendingTasks = state.tasks.filter(t => t.status !== 'done');
    const quickStartBtn = document.getElementById('quick-start-btn');
    const quickSubject = document.getElementById('quick-task-subject');
    const quickTitle = document.getElementById('quick-task-title');
    const quickDesc = document.getElementById('quick-task-desc');

    if (pendingTasks.length > 0) {
      // Find highest priority pending task or fallback to first
      let nextTask = pendingTasks.find(t => t.priority === 'High') || pendingTasks[0];
      const subject = state.subjects.find(s => s.id === nextTask.subjectId);
      
      quickStartBtn.style.display = 'inline-flex';
      quickStartBtn.dataset.taskId = nextTask.id;
      
      if (subject) {
        quickSubject.innerText = subject.name;
        quickSubject.style.backgroundColor = subject.color + '1a';
        quickSubject.style.color = subject.color;
        quickSubject.style.border = `1px solid ${subject.color}33`;
        quickSubject.style.display = 'inline-block';
      } else {
        quickSubject.style.display = 'none';
      }

      quickTitle.innerText = nextTask.title;
      quickDesc.innerText = nextTask.description || 'No description provided.';
    } else {
      quickStartBtn.style.display = 'none';
      quickStartBtn.removeAttribute('data-task-id');
      quickSubject.style.display = 'none';
      quickTitle.innerText = 'No pending tasks';
      quickDesc.innerText = 'Add some tasks in the Planner section to queue your studying.';
    }

    // 5. Dashboard Priority Panel list
    const highPriorityList = document.getElementById('dashboard-high-priority-list');
    highPriorityList.innerHTML = '';
    const highTasks = state.tasks.filter(t => t.priority === 'High' && t.status !== 'done');

    if (highTasks.length === 0) {
      highPriorityList.innerHTML = `
        <div class="empty-state">
          <i data-lucide="check-square"></i>
          <p>No high-priority tasks left! Great work.</p>
        </div>`;
    } else {
      highTasks.forEach(task => {
        const subject = state.subjects.find(s => s.id === task.subjectId);
        const subjectName = subject ? subject.name : 'General';
        const card = document.createElement('div');
        card.className = 'dash-task-card';
        card.innerHTML = `
          <div class="dash-task-info">
            <span class="task-card-title">${task.title}</span>
            <div class="dash-task-meta">
              <span class="priority-badge high">HIGH</span>
              <span style="color: ${subject ? subject.color : 'inherit'}">${subjectName}</span>
            </div>
          </div>
          <div class="dash-task-actions">
            <button class="btn btn-secondary btn-icon focus-now-btn" data-id="${task.id}" title="Focus Now">
              <i data-lucide="play"></i>
              <span>Focus</span>
            </button>
          </div>
        `;
        
        card.querySelector('.focus-now-btn').addEventListener('click', () => {
          activeTaskSelect.value = task.id;
          document.getElementById('nav-timer').click();
          startTimer();
        });

        highPriorityList.appendChild(card);
      });
    }

    lucide.createIcons();
  }

  // ==========================================================================
  // 8. PROGRESS ANALYTICS & CHARTS
  // ==========================================================================
  
  let weeklyTrendChartInstance = null;
  let subjectDistributionChartInstance = null;

  function renderCharts() {
    if (!window.Chart) return;

    // Destroy existing instances to avoid canvas duplicates/flashing on hovers
    if (weeklyTrendChartInstance) weeklyTrendChartInstance.destroy();
    if (subjectDistributionChartInstance) subjectDistributionChartInstance.destroy();

    // Setup chart general defaults for beautiful styles
    Chart.defaults.color = '#9ca3af';
    Chart.defaults.font.family = 'Inter, sans-serif';

    // 1. Data Calculation: Weekly Trend (Last 7 days)
    const dates = [];
    const minutesPerDay = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];
      dates.push(d.toLocaleDateString('en-US', { weekday: 'short', month: 'numeric', day: 'numeric' }));
      
      const dayMins = state.logs
        .filter(log => log.timestamp.split('T')[0] === dateStr)
        .reduce((sum, log) => sum + log.duration, 0);
      
      // Convert to Hours for cleaner dashboard graphs
      minutesPerDay.push((dayMins / 60).toFixed(2));
    }

    // Render Weekly Trend Chart
    const ctxTrend = document.getElementById('weeklyTrendChart').getContext('2d');
    weeklyTrendChartInstance = new Chart(ctxTrend, {
      type: 'line',
      data: {
        labels: dates,
        datasets: [{
          label: 'Hours Focused',
          data: minutesPerDay,
          borderColor: '#8b5cf6',
          backgroundColor: 'rgba(139, 92, 246, 0.08)',
          borderWidth: 3,
          fill: true,
          tension: 0.35,
          pointBackgroundColor: '#8b5cf6',
          pointHoverRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          y: {
            grid: { color: 'rgba(255, 255, 255, 0.04)' },
            beginAtZero: true,
            ticks: { stepSize: 0.5 }
          },
          x: {
            grid: { display: false }
          }
        }
      }
    });

    // 2. Data Calculation: Subject Distribution (Minutes)
    const subjectsMap = {};
    state.logs.forEach(log => {
      const subject = state.subjects.find(s => s.id === log.subjectId);
      const name = subject ? subject.name : 'General Focus';
      subjectsMap[name] = (subjectsMap[name] || 0) + log.duration;
    });

    const subjectLabels = Object.keys(subjectsMap);
    const subjectMinutes = Object.values(subjectsMap);
    
    // Dynamically retrieve color map
    const subjectColors = subjectLabels.map(label => {
      const sub = state.subjects.find(s => s.name === label);
      return sub ? sub.color : '#4b5563'; // fallback dark gray for general
    });

    // Render Distribution Doughnut Chart
    const ctxDist = document.getElementById('subjectDistributionChart').getContext('2d');
    if (subjectLabels.length === 0) {
      // Empty display workaround
      subjectLabels.push('No Sessions Logged');
      subjectMinutes.push(1);
      subjectColors.push('rgba(255,255,255,0.06)');
    }

    subjectDistributionChartInstance = new Chart(ctxDist, {
      type: 'doughnut',
      data: {
        labels: subjectLabels,
        datasets: [{
          data: subjectMinutes,
          backgroundColor: subjectColors,
          borderWidth: 0,
          hoverOffset: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'right',
            labels: { boxWidth: 12, padding: 16 }
          }
        },
        cutout: '70%'
      }
    });

    // 3. Calculate Overall Analytics Metrics
    const totalMins = state.logs.reduce((sum, log) => sum + log.duration, 0);
    const hours = Math.floor(totalMins / 60);
    const mins = totalMins % 60;
    document.getElementById('total-focus-time').innerText = `${hours}h ${mins}m`;
    document.getElementById('analytics-total-sessions').innerText = `${state.logs.length} sessions completed`;

    const avgMinutes = state.logs.length > 0 ? (totalMins / state.logs.length).toFixed(1) : '0.0';
    document.getElementById('avg-session-length').innerText = `${avgMinutes}m`;

    const completed = state.tasks.filter(t => t.status === 'done').length;
    const totalT = state.tasks.length;
    document.getElementById('total-completed-tasks').innerText = completed;
    
    const completionRate = totalT > 0 ? Math.round((completed / totalT) * 100) : 0;
    document.getElementById('analytics-completion-rate').innerText = `${completionRate}% of total tasks completed`;

    // 4. Render Table History Logs
    const historyBody = document.getElementById('history-logs-tbody');
    historyBody.innerHTML = '';
    
    if (state.logs.length === 0) {
      historyBody.innerHTML = `
        <tr>
          <td colspan="4" class="empty-table-cell">No focus sessions completed yet.</td>
        </tr>`;
      return;
    }

    // Sort by latest log descending
    const sortedLogs = [...state.logs].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    sortedLogs.forEach(log => {
      const task = state.tasks.find(t => t.id === log.taskId);
      const subject = state.subjects.find(s => s.id === log.subjectId);
      
      const taskName = task ? task.title : 'General Study Block';
      const subjectName = subject ? subject.name : 'General';
      const subjectColor = subject ? subject.color : '#6b7280';
      
      const date = new Date(log.timestamp);
      const dateFormatted = date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) + ' ' + 
                            date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });

      const row = document.createElement('tr');
      row.innerHTML = `
        <td>${dateFormatted}</td>
        <td>
          <span style="display:inline-block; width:8px; height:8px; border-radius:50%; background-color:${subjectColor}; margin-right:6px;"></span>
          ${subjectName}
        </td>
        <td style="font-weight: 500;">${taskName}</td>
        <td>${log.duration} mins</td>
      `;
      historyBody.appendChild(row);
    });
  }

  // Clear focus log metrics
  document.getElementById('clear-logs-btn').addEventListener('click', () => {
    if (confirm('Are you sure you want to clear your study session logs? Streaks and task configurations will remain.')) {
      state.logs = [];
      saveState();
      renderCharts();
      updateDashboardUI();
    }
  });

  // ==========================================================================
  // 9. CONFIGURATION & PREFERENCES
  // ==========================================================================
  
  const settingsFocus = document.getElementById('settings-focus-duration');
  const settingsShort = document.getElementById('settings-short-break');
  const settingsLong = document.getElementById('settings-long-break');
  const settingsInterval = document.getElementById('settings-long-interval');
  const settingsDailyTarget = document.getElementById('settings-daily-target');
  const settingsSoundSelect = document.getElementById('settings-sound-select');
  const testSoundBtn = document.getElementById('test-sound-btn');
  const resetAllDataBtn = document.getElementById('reset-all-data-btn');

  function populateSettingsUI() {
    settingsFocus.value = state.settings.focusDuration;
    settingsShort.value = state.settings.shortBreak;
    settingsLong.value = state.settings.longBreak;
    settingsInterval.value = state.settings.longInterval;
    settingsDailyTarget.value = state.settings.dailyTarget;
    settingsSoundSelect.value = state.settings.alertSound;
  }

  // Event listeners for inputs to save setting state instantly
  [settingsFocus, settingsShort, settingsLong, settingsInterval, settingsDailyTarget, settingsSoundSelect].forEach(input => {
    input.addEventListener('change', () => {
      const focus = Math.max(1, parseInt(settingsFocus.value) || 25);
      const short = Math.max(1, parseInt(settingsShort.value) || 5);
      const long = Math.max(1, parseInt(settingsLong.value) || 15);
      const interval = Math.max(1, parseInt(settingsInterval.value) || 4);
      const dailyTarget = Math.max(10, parseInt(settingsDailyTarget.value) || 120);
      const sound = settingsSoundSelect.value;

      state.settings = {
        focusDuration: focus,
        shortBreak: short,
        longBreak: long,
        longInterval: interval,
        dailyTarget: dailyTarget,
        alertSound: sound
      };

      saveState();
      
      // Update running constraints
      syncTimerDurations();
      updateDashboardUI();
    });
  });

  // Test Sound trigger
  testSoundBtn.addEventListener('click', () => {
    playAlertChime(settingsSoundSelect.value);
  });

  // Master Data Reset
  resetAllDataBtn.addEventListener('click', () => {
    if (confirm('DANGER! This action deletes all tasks, logs, streaks, and subject categories permanently. This cannot be undone. Are you absolutely sure?')) {
      localStorage.removeItem('aetherstudy_state');
      loadState();
      populateSettingsUI();
      syncTimerDurations();
      populateSubjectDropdowns();
      renderSubjectsList();
      renderTasksList();
      updateDashboardUI();
      renderCharts();
      alert('Application settings and statistics have been reset.');
    }
  });

  // ==========================================================================
  // 10. INITIALIZATION
  // ==========================================================================
  
  function init() {
    loadState();
    
    // Sync UI Forms
    populateSettingsUI();
    populateSubjectDropdowns();
    
    // Render checklists
    renderSubjectsList();
    renderTasksList();
    
    // Dashboard analytics
    updateDashboardUI();
    
    // Set timer clock displays
    syncTimerDurations();
  }

  init();
});
