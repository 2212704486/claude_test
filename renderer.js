const { ipcRenderer } = require('electron');

class PomodoroTimer {
  constructor() {
    this.settings = {
      focusTime: 25,
      shortBreak: 5,
      longBreak: 15,
      targetPomodoros: 4
    };

    this.state = {
      mode: 'focus',
      timeRemaining: 25 * 60,
      totalTime: 25 * 60,
      isRunning: false,
      pomodoroCount: 0,
      intervalId: null
    };

    this.initElements();
    this.bindEvents();
    this.updateDisplay();
  }

  initElements() {
    this.elements = {
      modeLabel: document.getElementById('modeLabel'),
      timerDisplay: document.getElementById('timerDisplay'),
      progressBar: document.getElementById('progressBar'),
      pomodoroIndicator: document.getElementById('pomodoroIndicator'),
      pomodoroCount: document.getElementById('pomodoroCount'),
      targetCount: document.getElementById('targetCount'),
      startBtn: document.getElementById('startBtn'),
      pauseBtn: document.getElementById('pauseBtn'),
      resetBtn: document.getElementById('resetBtn'),
      settingsBtn: document.getElementById('settingsBtn'),
      settingsModal: document.getElementById('settingsModal'),
      focusTime: document.getElementById('focusTime'),
      shortBreak: document.getElementById('shortBreak'),
      longBreak: document.getElementById('longBreak'),
      targetPomodoros: document.getElementById('targetPomodoros'),
      cancelBtn: document.getElementById('cancelBtn'),
      saveBtn: document.getElementById('saveBtn')
    };
  }

  bindEvents() {
    this.elements.startBtn.addEventListener('click', () => this.start());
    this.elements.pauseBtn.addEventListener('click', () => this.pause());
    this.elements.resetBtn.addEventListener('click', () => this.reset());
    this.elements.settingsBtn.addEventListener('click', () => this.openSettings());
    this.elements.cancelBtn.addEventListener('click', () => this.closeSettings());
    this.elements.saveBtn.addEventListener('click', () => this.saveSettings());

    this.elements.settingsModal.addEventListener('click', (e) => {
      if (e.target === this.elements.settingsModal) {
        this.closeSettings();
      }
    });
  }

  start() {
    if (this.state.isRunning) return;

    this.state.isRunning = true;
    this.elements.startBtn.disabled = true;
    this.elements.pauseBtn.disabled = false;
    this.elements.timerDisplay.classList.add('running');
    this.elements.timerDisplay.classList.remove('paused');

    this.state.intervalId = setInterval(() => {
      this.tick();
    }, 1000);
  }

  pause() {
    if (!this.state.isRunning) return;

    this.state.isRunning = false;
    clearInterval(this.state.intervalId);
    this.elements.startBtn.disabled = false;
    this.elements.pauseBtn.disabled = true;
    this.elements.timerDisplay.classList.remove('running');
    this.elements.timerDisplay.classList.add('paused');
  }

  reset() {
    this.pause();
    this.setTimeForMode();
    this.elements.timerDisplay.classList.remove('paused');
    this.updateDisplay();
  }

  tick() {
    if (this.state.timeRemaining > 0) {
      this.state.timeRemaining--;
      this.updateDisplay();
    } else {
      this.onTimerComplete();
    }
  }

  onTimerComplete() {
    this.pause();

    if (this.state.mode === 'focus') {
      this.state.pomodoroCount++;
      this.updatePomodoroCount();
      this.updatePomodoroIndicators();

      if (this.state.pomodoroCount >= this.settings.targetPomodoros) {
        this.showNotification('番茄钟', '完成4个番茄！开始长休息吧！');
        this.switchMode('longBreak');
        this.state.pomodoroCount = 0;
        this.updatePomodoroCount();
        this.updatePomodoroIndicators();
      } else {
        this.showNotification('番茄钟', '专注时间结束，该休息了！');
        this.switchMode('shortBreak');
      }
    } else {
      this.showNotification('番茄钟', '休息结束，继续专注！');
      this.switchMode('focus');
    }
  }

  switchMode(mode) {
    this.state.mode = mode;
    this.setTimeForMode();
    this.updateModeDisplay();
    this.updateDisplay();
  }

  setTimeForMode() {
    switch (this.state.mode) {
      case 'focus':
        this.state.timeRemaining = this.settings.focusTime * 60;
        this.state.totalTime = this.settings.focusTime * 60;
        break;
      case 'shortBreak':
        this.state.timeRemaining = this.settings.shortBreak * 60;
        this.state.totalTime = this.settings.shortBreak * 60;
        break;
      case 'longBreak':
        this.state.timeRemaining = this.settings.longBreak * 60;
        this.state.totalTime = this.settings.longBreak * 60;
        break;
    }
  }

  updateDisplay() {
    const minutes = Math.floor(this.state.timeRemaining / 60);
    const seconds = this.state.timeRemaining % 60;
    this.elements.timerDisplay.textContent =
      `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;

    this.updateProgressBar();
  }

  updateProgressBar() {
    const circumference = 2 * Math.PI * 45;
    const progress = 1 - (this.state.timeRemaining / this.state.totalTime);
    const offset = circumference * (1 - progress);
    this.elements.progressBar.style.strokeDashoffset = offset;
  }

  updateModeDisplay() {
    const isRest = this.state.mode === 'shortBreak' || this.state.mode === 'longBreak';
    this.elements.modeLabel.textContent = isRest ? '休息' : '专注';
    this.elements.modeLabel.classList.toggle('rest', isRest);
    this.elements.progressBar.classList.toggle('rest', isRest);
  }

  updatePomodoroCount() {
    this.elements.pomodoroCount.textContent = this.state.pomodoroCount;
    this.elements.targetCount.textContent = this.settings.targetPomodoros;
  }

  updatePomodoroIndicators() {
    const dots = this.elements.pomodoroIndicator.querySelectorAll('.dot');
    dots.forEach((dot, index) => {
      dot.classList.remove('completed', 'current');
      if (index < this.state.pomodoroCount) {
        dot.classList.add('completed');
      } else if (index === this.state.pomodoroCount && this.state.mode === 'focus') {
        dot.classList.add('current');
      }
    });
  }

  openSettings() {
    this.elements.focusTime.value = this.settings.focusTime;
    this.elements.shortBreak.value = this.settings.shortBreak;
    this.elements.longBreak.value = this.settings.longBreak;
    this.elements.targetPomodoros.value = this.settings.targetPomodoros;
    this.elements.settingsModal.classList.add('active');
  }

  closeSettings() {
    this.elements.settingsModal.classList.remove('active');
  }

  saveSettings() {
    const focusTime = parseInt(this.elements.focusTime.value, 10);
    const shortBreak = parseInt(this.elements.shortBreak.value, 10);
    const longBreak = parseInt(this.elements.longBreak.value, 10);
    const targetPomodoros = parseInt(this.elements.targetPomodoros.value, 10);

    if (focusTime < 1 || focusTime > 60 ||
        shortBreak < 1 || shortBreak > 30 ||
        longBreak < 1 || longBreak > 60 ||
        targetPomodoros < 1 || targetPomodoros > 12) {
      return;
    }

    this.settings = {
      focusTime,
      shortBreak,
      longBreak,
      targetPomodoros
    };

    if (!this.state.isRunning) {
      this.setTimeForMode();
      this.updateDisplay();
    }

    this.updatePomodoroCount();
    this.updatePomodoroIndicators();
    this.closeSettings();
  }

  showNotification(title, body) {
    if (Notification.permission === 'granted') {
      new Notification(title, { body });
    } else if (Notification.permission !== 'denied') {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification(title, { body });
        }
      });
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  new PomodoroTimer();
});
