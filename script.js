/* ==========================================================================
   INTERACTIVE LOGIC FOR BUDDHISM LEARNING WEB APP (ป.1)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

  // ==========================================
  // 1. SOUND SYSTEM (WEB AUDIO API SYNTHESIZER)
  // ==========================================
  let audioCtx = null;
  let meditationOsc1 = null;
  let meditationOsc2 = null;
  let meditationGain = null;
  let isSoundMuted = false;

  // Initialize Audio Context on first interaction
  function initAudio() {
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  // Play a simple synthesized note
  function playNote(freq, type, duration, delay = 0) {
    if (!audioCtx || isSoundMuted) return;
    
    setTimeout(() => {
      try {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        
        gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + duration);
        
        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
      } catch (e) {
        console.log("Audio play error", e);
      }
    }, delay);
  }

  // Sound Effect: Correct Answer (Happy melody)
  function playCorrectSound() {
    initAudio();
    playNote(523.25, 'triangle', 0.15, 0);   // C5
    playNote(659.25, 'triangle', 0.15, 100); // E5
    playNote(783.99, 'triangle', 0.3, 200);  // G5
  }

  // Sound Effect: Wrong Answer (Sad buzz)
  function playWrongSound() {
    initAudio();
    if (!audioCtx || isSoundMuted) return;
    try {
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(130, audioCtx.currentTime); // Low buzz
      osc.frequency.linearRampToValueAtTime(80, audioCtx.currentTime + 0.3);
      
      gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gainNode.gain.linearRampToValueAtTime(0.0001, audioCtx.currentTime + 0.3);
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.3);
    } catch (e) {
      console.log(e);
    }
  }

  // Sound Effect: Fanfare (Quiz completion)
  function playFanfareSound() {
    initAudio();
    playNote(523.25, 'sine', 0.15, 0);   // C5
    playNote(659.25, 'sine', 0.15, 100); // E5
    playNote(783.99, 'sine', 0.15, 200); // G5
    playNote(1046.50, 'sine', 0.5, 300); // C6
  }

  // Sound Effect: Meditation Singing Bowl (Ambient drone)
  function startMeditationMusic() {
    initAudio();
    if (!audioCtx || isSoundMuted) return;
    try {
      meditationOsc1 = audioCtx.createOscillator();
      meditationOsc2 = audioCtx.createOscillator();
      meditationGain = audioCtx.createGain();
      const filter = audioCtx.createBiquadFilter();

      meditationOsc1.type = 'sine';
      meditationOsc1.frequency.setValueAtTime(256.0, audioCtx.currentTime); // C4 (approx singing bowl)
      
      meditationOsc2.type = 'sine';
      meditationOsc2.frequency.setValueAtTime(257.5, audioCtx.currentTime); // Slightly detuned for beating effect

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(400, audioCtx.currentTime);

      meditationGain.gain.setValueAtTime(0, audioCtx.currentTime);
      // Gentle fade-in
      meditationGain.gain.linearRampToValueAtTime(0.25, audioCtx.currentTime + 2.0);

      meditationOsc1.connect(meditationGain);
      meditationOsc2.connect(meditationGain);
      meditationGain.connect(filter);
      filter.connect(audioCtx.destination);

      meditationOsc1.start();
      meditationOsc2.start();
    } catch (e) {
      console.log("Error starting meditation music:", e);
    }
  }

  function stopMeditationMusic() {
    if (meditationGain && audioCtx) {
      try {
        const currentVal = meditationGain.gain.value;
        meditationGain.gain.cancelScheduledValues(audioCtx.currentTime);
        meditationGain.gain.setValueAtTime(currentVal, audioCtx.currentTime);
        // Gentle fade-out
        meditationGain.gain.linearRampToValueAtTime(0, audioCtx.currentTime + 1.0);
        
        const osc1 = meditationOsc1;
        const osc2 = meditationOsc2;
        setTimeout(() => {
          try {
            osc1.stop();
            osc2.stop();
          } catch(e){}
        }, 1100);
      } catch (e) {
        console.log(e);
      }
    }
    meditationOsc1 = null;
    meditationOsc2 = null;
    meditationGain = null;
  }

  // ==========================================
  // 2. TAB SYSTEM HANDLER
  // ==========================================
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', (e) => {
      initAudio(); // Initialize audio on tab change (valid user interaction)
      
      // Stop meditation if user switches away from meditation tab
      if (btn.getAttribute('data-tab') !== 'meditate-tab' && isMeditating) {
        stopMeditation();
      }

      const targetTab = btn.getAttribute('data-tab');

      // Update Active Tab Button
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      // Show/Hide Tab Contents
      tabContents.forEach(content => {
        if (content.id === targetTab) {
          content.classList.add('active');
        } else {
          content.classList.remove('active');
        }
      });
      
      // Play a small click bubble sound
      playNote(600, 'sine', 0.08);
      
      // Smooth scroll to top of content container for good mobile UX
      document.querySelector('.content-container').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  // ==========================================
  // 3. QUIZ GAME LOGIC
  // ==========================================
  const quizData = [
    {
      question: "1. พระพุทธเจ้าประสูติ (เกิด) ใต้ต้นไม้อะไรเอ่ย? 🌳",
      options: [
        "ต้นมะม่วง 🥭",
        "ต้นสาละ 🌸",
        "ต้นมะพร้าว 🥥"
      ],
      correct: 1,
      fact: "เก่งมากครับ! พระพุทธเจ้าประสูติใต้ 'ต้นสาละ' 🌸 ในสวนป่าที่สวยงามครับ"
    },
    {
      question: "2. ดอกไม้ชนิดใดที่ผุดขึ้นมารองรับเท้าของเจ้าชายตอนเกิด? 🌸",
      options: [
        "ดอกมะลิสีขาว 🌼",
        "ดอกกุหลาบสีแดง 🌹",
        "ดอกบัวสีชมพู 🪷"
      ],
      correct: 2,
      fact: "ถูกต้องที่สุด! มี 'ดอกบัว' รองรับถึง 7 ดอกตามจำนวนก้าวที่เดินเลยนะ!"
    },
    {
      question: "3. แก้ว 3 ประการ หรือ 'พระรัตนตรัย' ประกอบด้วยอะไรบ้าง? 💎",
      options: [
        "พ่อ แม่ และคุณครู 👨‍👩‍👧",
        "พระพุทธ พระธรรม และพระสงฆ์ 🌟",
        "ดิน น้ำ และท้องฟ้า 🌍"
      ],
      correct: 1,
      fact: "ยอดเยี่ยมมาก! พระพุทธ (ผู้สอน) + พระธรรม (คำสอน) + พระสงฆ์ (ผู้แนะนำ) ครบ 3 แก้ววิเศษ"
    },
    {
      question: "4. การไม่รังแกสัตว์ ไม่โกหก และไม่หยิบของคนอื่นโดยไม่ขอ จัดเป็นโอวาทข้อใด? 🛑",
      options: [
        "การไม่ทำความชั่ว ❌",
        "การทำแต่ความดี ✅",
        "การทำใจให้แจ่มใส 🧘"
      ],
      correct: 0,
      fact: "ถูกต้องครับ! การละเว้นการทำสิ่งไม่ดีที่ทำให้ผู้อื่นเสียใจ คือการไม่ทำชั่วครับ"
    },
    {
      question: "5. วันใดเอ่ยที่มีเหตุการณ์ 'ประสูติ ตรัสรู้ ปรินิพพาน' เกิดขึ้นในวันเพ็ญเดียวกันอย่างน่ามหัศจรรย์? 📅",
      options: [
        "วันมาฆบูชา 🌕",
        "วันวิสาขบูชา 🌸",
        "วันอาสาฬหบูชา ☸️"
      ],
      correct: 1,
      fact: "ยินดีด้วยครับ! วันวิสาขบูชาเป็นวันที่มีเหตุการณ์สำคัญเกิดขึ้นตรงกันในวันเพ็ญเดือน 6 ครับ"
    }
  ];

  let currentQuestionIndex = 0;
  let quizScore = 0;

  const quizStartScreen = document.getElementById('quiz-start-screen');
  const quizPlayScreen = document.getElementById('quiz-play-screen');
  const quizResultScreen = document.getElementById('quiz-result-screen');
  
  const btnStartQuiz = document.getElementById('btn-start-quiz');
  const btnRestartQuiz = document.getElementById('btn-restart-quiz');
  
  const questionNumberText = document.getElementById('question-number-text');
  const currentScoreText = document.getElementById('current-score-text');
  const questionText = document.getElementById('question-text');
  const optionsContainer = document.getElementById('options-container');
  const feedbackText = document.getElementById('feedback-text');
  const progressBar = document.getElementById('quiz-progress');

  const finalScoreText = document.getElementById('final-score-text');
  const rewardBadgeMedia = document.getElementById('reward-badge-media');
  const badgeTitle = document.getElementById('badge-title');
  const badgeDescription = document.getElementById('badge-description');

  // Start Quiz
  btnStartQuiz.addEventListener('click', () => {
    initAudio();
    quizStartScreen.classList.remove('active');
    quizPlayScreen.classList.add('active');
    
    currentQuestionIndex = 0;
    quizScore = 0;
    currentScoreText.textContent = quizScore;
    
    showQuestion();
    playNote(440, 'sine', 0.15); // Start note
  });

  // Display Question
  function showQuestion() {
    feedbackText.classList.remove('show');
    feedbackText.textContent = "";
    
    const currentQuestion = quizData[currentQuestionIndex];
    questionText.textContent = currentQuestion.question;
    questionNumberText.textContent = `คำถามข้อที่ ${currentQuestionIndex + 1} / ${quizData.length}`;
    
    // Progress Bar
    const progressPercent = ((currentQuestionIndex) / quizData.length) * 100;
    progressBar.style.width = `${progressPercent}%`;

    // Render Options
    optionsContainer.innerHTML = "";
    currentQuestion.options.forEach((option, idx) => {
      const button = document.createElement('button');
      button.className = "option-btn";
      button.innerHTML = `<span class="option-indicator font-itim">🥚</span> <span>${option}</span>`;
      
      button.addEventListener('click', () => handleOptionClick(idx, button));
      optionsContainer.appendChild(button);
    });
  }

  // Option Click Handler
  function handleOptionClick(selectedIndex, clickedButton) {
    const currentQuestion = quizData[currentQuestionIndex];
    const optionButtons = optionsContainer.querySelectorAll('.option-btn');
    
    // Disable all options
    optionButtons.forEach(btn => btn.disabled = true);

    const isCorrect = selectedIndex === currentQuestion.correct;
    
    if (isCorrect) {
      clickedButton.classList.add('correct');
      clickedButton.querySelector('.option-indicator').textContent = "✨";
      quizScore++;
      currentScoreText.textContent = quizScore;
      feedbackText.textContent = `🎉 ถูกต้องแล้วคร้าบ! ${currentQuestion.fact}`;
      feedbackText.style.color = "#2E7D32";
      playCorrectSound();
    } else {
      clickedButton.classList.add('wrong');
      clickedButton.querySelector('.option-indicator').textContent = "❌";
      
      // Highlight the correct answer
      optionButtons[currentQuestion.correct].classList.add('correct');
      optionButtons[currentQuestion.correct].querySelector('.option-indicator').textContent = "✨";
      
      feedbackText.textContent = `💡 ลองใหม่นะ! ${currentQuestion.fact}`;
      feedbackText.style.color = "#C62828";
      playWrongSound();
    }

    feedbackText.classList.add('show');

    // Wait and go to next question or results
    setTimeout(() => {
      currentQuestionIndex++;
      if (currentQuestionIndex < quizData.length) {
        showQuestion();
      } else {
        showResults();
      }
    }, 2500);
  }

  // Show Results & Assign Badges
  function showResults() {
    quizPlayScreen.classList.remove('active');
    quizResultScreen.classList.add('active');
    
    progressBar.style.width = "100%";
    finalScoreText.textContent = quizScore;

    let badgeSvg = "";
    
    if (quizScore === 5) {
      // Golden Crown Badge (5/5)
      badgeSvg = `
        <svg viewBox="0 0 100 100" class="badge-svg">
          <circle cx="50" cy="50" r="45" fill="#FFE082" stroke="#FFB300" stroke-width="4" />
          <polygon points="50,15 62,38 88,38 68,54 75,80 50,65 25,80 32,54 12,38 38,38" fill="#FFC107" />
          <circle cx="50" cy="48" r="8" fill="#FFF9C4" />
          <path d="M30 65 Q50 75 70 65" stroke="#FF8F00" stroke-width="3" fill="none" stroke-linecap="round" />
        </svg>
      `;
      badgeTitle.textContent = "🏆 เหรียญทองเก่งยอดเยี่ยม!";
      badgeDescription.textContent = "สุดยอดไปเลยครับตอบถูกทุกข้อเลย! เป็นเด็กเก่งพระพุทธศาสนารุ่นจิ๋วพรรษาแรกเลยครับ 🌟";
      badgeTitle.style.color = "#FF8F00";
    } else if (quizScore >= 3) {
      // Silver Medal (3-4/5)
      badgeSvg = `
        <svg viewBox="0 0 100 100" class="badge-svg">
          <circle cx="50" cy="50" r="45" fill="#ECEFF1" stroke="#90A4AE" stroke-width="4" />
          <circle cx="50" cy="50" r="32" fill="#CFD8DC" />
          <text x="50" y="62" font-family="Itim" font-size="36" fill="#546E7A" text-anchor="middle">คนเก่ง</text>
        </svg>
      `;
      badgeTitle.textContent = "🥇 เหรียญเงินคนเก่งใจสว่าง!";
      badgeDescription.textContent = "เก่งมากเลยครับ! เกือบตอบถูกครบทุกข้อแล้ว แถบเนื้อหาอีกรอบก็เต็มแน่นอนจ้า ✨";
      badgeTitle.style.color = "#546E7A";
    } else {
      // Bronze / Star Medal (0-2/5)
      badgeSvg = `
        <svg viewBox="0 0 100 100" class="badge-svg">
          <circle cx="50" cy="50" r="45" fill="#FFCC80" stroke="#E65100" stroke-width="4" />
          <polygon points="50,25 57,40 75,40 60,50 67,68 50,58 33,68 40,50 25,40 43,40" fill="#FFB74D" />
        </svg>
      `;
      badgeTitle.textContent = "⭐ เหรียญทองแดงความพยายาม!";
      badgeDescription.textContent = "หนูพยายามได้ดีมากเลยครับ ลองกลับไปทบทวนแท็บเนื้อหาและกลับมาเล่นเกมใหม่อีกรอบนะครับ สู้ๆ 💖";
      badgeTitle.style.color = "#E65100";
    }

    rewardBadgeMedia.innerHTML = badgeSvg;
    playFanfareSound();
  }

  // Restart Quiz
  btnRestartQuiz.addEventListener('click', () => {
    initAudio();
    quizResultScreen.classList.remove('active');
    quizStartScreen.classList.add('active');
    playNote(400, 'sine', 0.1);
  });

  // ==========================================
  // 4. MEDITATION LOGIC
  // ==========================================
  let isMeditating = false;
  let timeLeft = 60;
  let timerInterval = null;
  let breathingInterval = null;
  
  const breathingCircle = document.getElementById('breathing-circle');
  const breathingText = document.getElementById('breathing-text');
  const timerDisplay = document.getElementById('meditate-timer');
  const btnMeditateStart = document.getElementById('btn-meditate-start');
  const btnMeditateStop = document.getElementById('btn-meditate-stop');
  const btnSoundToggle = document.getElementById('btn-sound-toggle');
  
  const meditateSuccessModal = document.getElementById('meditate-success-modal');
  const btnCloseSuccess = document.getElementById('btn-close-success');

  // Sound Toggle
  btnSoundToggle.addEventListener('click', () => {
    isSoundMuted = !isSoundMuted;
    if (isSoundMuted) {
      btnSoundToggle.textContent = "🔇 เสียงดนตรีสมาธิ: ปิดอยู่";
      btnSoundToggle.classList.add('mute');
      if (isMeditating) stopMeditationMusic();
    } else {
      btnSoundToggle.textContent = "🔊 เสียงดนตรีสมาธิ: เปิดอยู่";
      btnSoundToggle.classList.remove('mute');
      if (isMeditating) startMeditationMusic();
    }
    initAudio();
  });

  // Start Meditation
  btnMeditateStart.addEventListener('click', () => {
    initAudio();
    startMeditation();
  });

  // Stop Meditation
  btnMeditateStop.addEventListener('click', () => {
    stopMeditation();
  });

  // Close Success Modal
  btnCloseSuccess.addEventListener('click', () => {
    meditateSuccessModal.classList.add('hide');
    playNote(480, 'sine', 0.1);
  });

  function startMeditation() {
    isMeditating = true;
    timeLeft = 60;
    timerDisplay.textContent = formatTime(timeLeft);
    
    btnMeditateStart.classList.add('hide');
    btnMeditateStop.classList.remove('hide');
    
    // Start Singing Bowl Drone
    startMeditationMusic();

    // Reset breathing state and start animation loops
    runBreathingCycle();
    breathingInterval = setInterval(runBreathingCycle, 8000); // 8-second total loop

    // Timer Countdown
    timerInterval = setInterval(() => {
      timeLeft--;
      timerDisplay.textContent = formatTime(timeLeft);
      
      if (timeLeft <= 0) {
        finishMeditation();
      }
    }, 1000);
  }

  function runBreathingCycle() {
    if (!isMeditating) return;
    
    // Phase 1: Inhale (4s)
    breathingCircle.className = "meditation-breathing-circle inhale";
    breathingText.innerHTML = "หายใจเข้า...<br>ท้องพองหนอ 🎈";
    
    // Play a gentle rising sub-bell
    playNote(329.63, 'sine', 0.35); // E4 note

    // Phase 2: Exhale (4s later)
    setTimeout(() => {
      if (!isMeditating) return;
      breathingCircle.className = "meditation-breathing-circle exhale";
      breathingText.innerHTML = "หายใจออก...<br>ท้องยุบหนอ 🍃";
      
      // Play a gentle falling sub-bell
      playNote(261.63, 'sine', 0.45); // C4 note
    }, 4000);
  }

  function stopMeditation() {
    isMeditating = false;
    
    // Stop intervals
    clearInterval(timerInterval);
    clearInterval(breathingInterval);
    
    // Reset buttons and view
    btnMeditateStart.classList.remove('hide');
    btnMeditateStop.classList.add('hide');
    
    breathingCircle.className = "meditation-breathing-circle";
    breathingText.textContent = "พร้อมฝึกกดปุ่มด้านล่าง";
    timerDisplay.textContent = "01:00";
    
    // Stop drone music
    stopMeditationMusic();
  }

  function finishMeditation() {
    stopMeditation();
    
    // Show victory overlay
    meditateSuccessModal.classList.remove('hide');
    
    // Play sweet victory bell (harmonized C major chord sound)
    playNote(261.63, 'sine', 0.8, 0);   // C4
    playNote(329.63, 'sine', 0.8, 100); // E4
    playNote(392.00, 'sine', 0.8, 200); // G4
    playNote(523.25, 'sine', 1.2, 300); // C5
  }

  function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  }

});
