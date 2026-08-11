// Pokesleep Energy Simulator Logic
document.addEventListener('DOMContentLoaded', () => {
  // DOM Elements
  const selectedFieldSelect = document.getElementById('selectedField');
  const fieldBadge = document.getElementById('fieldBadge');
  const currentDatetimeInput = document.getElementById('currentDatetime');
  const targetDatetimeInput = document.getElementById('targetDatetime');
  const btnSetNow = document.getElementById('btnSetNow');
  const currentEnergyInput = document.getElementById('currentEnergy');
  const targetRankSelect = document.getElementById('targetRank');
  const customTargetEnergyInput = document.getElementById('customTargetEnergy');
  
  // Status Display Elements
  const statusBanner = document.getElementById('statusBanner');
  const statusIcon = document.getElementById('statusIcon');
  const statusMessage = document.getElementById('statusMessage');
  const diffEnergyVal = document.getElementById('diffEnergyVal');
  const projectedEnergyVal = document.getElementById('projectedEnergyVal');
  const projectedRankVal = document.getElementById('projectedRankVal');
  const requiredPaceVal = document.getElementById('requiredPaceVal');

  let chartInstance = null;

  // Initialize Field Select Options
  function initFieldSelect() {
    selectedFieldSelect.innerHTML = '';
    const fieldNames = Object.keys(ALL_FIELDS_DATA);
    
    fieldNames.forEach((fieldName) => {
      const opt = document.createElement('option');
      opt.value = fieldName;
      opt.textContent = fieldName;
      if (fieldName === 'シアンの砂浜 EX') {
        opt.selected = true;
      }
      selectedFieldSelect.appendChild(opt);
    });

    updateFieldBadge();
  }

  // Update Header Field Badge
  function updateFieldBadge() {
    const selectedField = selectedFieldSelect.value;
    let icon = '🏝️';
    if (selectedField.includes('ワカクサ')) icon = '🌲';
    else if (selectedField.includes('シアン')) icon = '🌊';
    else if (selectedField.includes('トープ')) icon = '🌋';
    else if (selectedField.includes('ウノハナ')) icon = '❄️';
    else if (selectedField.includes('ラピスラズリ')) icon = '💎';
    else if (selectedField.includes('ゴールド')) icon = '⚡';
    else if (selectedField.includes('アンバー')) icon = '🍁';

    fieldBadge.textContent = `${icon} ${selectedField}`;
  }

  // Initialize Target Rank Select Options for current field
  function initRankSelect() {
    const selectedField = selectedFieldSelect.value || Object.keys(ALL_FIELDS_DATA)[0];
    const ranks = ALL_FIELDS_DATA[selectedField] || [];
    
    const previousSelectedEnergy = targetRankSelect.value;
    targetRankSelect.innerHTML = '';

    ranks.forEach((item) => {
      const opt = document.createElement('option');
      opt.value = item.totalEnergy;
      opt.textContent = `${item.name} (${item.totalEnergy.toLocaleString()} E)`;
      if (item.name === 'マスター 1') {
        opt.selected = true;
      }
      targetRankSelect.appendChild(opt);
    });
    
    // Add custom option
    const customOpt = document.createElement('option');
    customOpt.value = 'custom';
    customOpt.textContent = 'カスタム目標エナジーを直接入力...';
    targetRankSelect.appendChild(customOpt);

    updateFieldBadge();
  }

  // Format Date to YYYY-MM-DDTHH:mm for datetime-local
  function formatDatetimeLocal(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const hours = String(d.getHours()).padStart(2, '0');
    const minutes = String(d.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  }

  // Calculate Monday 04:00 AM of the week for given date
  function getStartOfWeekMon4AM(date) {
    const d = new Date(date);
    const currentDay = d.getDay(); // 0: Sun, 1: Mon, ...
    const currentHours = d.getHours();
    
    let daysToSubtract = 0;
    if (currentDay === 1) { // Monday
      if (currentHours < 4) {
        daysToSubtract = 7;
      } else {
        daysToSubtract = 0;
      }
    } else if (currentDay === 0) { // Sunday
      daysToSubtract = 6;
    } else {
      daysToSubtract = currentDay - 1;
    }

    const mon4AM = new Date(d);
    mon4AM.setDate(mon4AM.getDate() - daysToSubtract);
    mon4AM.setHours(4, 0, 0, 0);
    return mon4AM;
  }

  // Set default current and target datetime
  function setDefaults(overrideNow = true) {
    const now = overrideNow || !currentDatetimeInput.value ? new Date() : new Date(currentDatetimeInput.value);
    currentDatetimeInput.value = formatDatetimeLocal(now);

    const mon4AM = getStartOfWeekMon4AM(now);
    const sun21PM = new Date(mon4AM.getTime() + (6 * 24 + 17) * 60 * 60 * 1000);
    
    if (overrideNow || !targetDatetimeInput.value) {
      targetDatetimeInput.value = formatDatetimeLocal(sun21PM);
    }
  }

  // Find rank corresponding to energy for selected field
  function getRankForEnergy(energy) {
    const selectedField = selectedFieldSelect.value;
    const ranks = ALL_FIELDS_DATA[selectedField] || [];
    if (ranks.length === 0) return '-';

    let currentRank = ranks[0].name;
    for (let i = 0; i < ranks.length; i++) {
      if (energy >= ranks[i].totalEnergy) {
        currentRank = ranks[i].name;
      } else {
        break;
      }
    }
    return currentRank;
  }

  // Get current selected target energy
  function getTargetEnergy() {
    if (targetRankSelect.value === 'custom') {
      return parseFloat(customTargetEnergyInput.value) || 0;
    }
    return parseFloat(targetRankSelect.value) || 0;
  }

  // Main Calculation & UI Update
  function updateSimulation() {
    const currentVal = currentDatetimeInput.value;
    const targetVal = targetDatetimeInput.value;
    if (!currentVal || !targetVal) return;

    const currentDate = new Date(currentVal);
    const targetDate = new Date(targetVal);

    const startOfWeek = getStartOfWeekMon4AM(currentDate);

    let totalMs = targetDate.getTime() - startOfWeek.getTime();
    if (totalMs <= 0) totalMs = 1000 * 60 * 60;
    const totalHours = totalMs / (1000 * 60 * 60);

    let elapsedMs = currentDate.getTime() - startOfWeek.getTime();
    if (elapsedMs < 0) elapsedMs = 0;
    if (elapsedMs > totalMs) elapsedMs = totalMs;
    const elapsedHours = elapsedMs / (1000 * 60 * 60);

    const targetEnergy = getTargetEnergy();
    const currentEnergy = parseFloat(currentEnergyInput.value) || 0;

    const expectedEnergy = (targetEnergy / totalHours) * elapsedHours;
    const diff = currentEnergy - expectedEnergy;

    // Update Status Banner
    if (diff >= 0) {
      statusBanner.className = 'status-banner ahead';
      statusIcon.textContent = '🎉';
      statusMessage.textContent = `目標ペースを +${Math.round(diff).toLocaleString()} エナジー 上回っています！`;
    } else if (Math.abs(diff) < targetEnergy * 0.05) {
      statusBanner.className = 'status-banner ahead';
      statusIcon.textContent = '⚖️';
      statusMessage.textContent = `目標ほぼ通り！このペースを維持しましょう。`;
    } else if (Math.abs(diff) < targetEnergy * 0.15) {
      statusBanner.className = 'status-banner behind';
      statusIcon.textContent = '⚠️';
      statusMessage.textContent = `目標より ${Math.round(Math.abs(diff)).toLocaleString()} エナジー 遅れています。料理等で挽回を目指しましょう！`;
    } else {
      statusBanner.className = 'status-banner critical';
      statusIcon.textContent = '🚨';
      statusMessage.textContent = `目標より ${Math.round(Math.abs(diff)).toLocaleString()} エナジー 遅れています。ペースアップが必要です！`;
    }

    // Update Metric Boxes
    diffEnergyVal.textContent = `${diff >= 0 ? '+' : ''}${Math.round(diff).toLocaleString()}`;
    diffEnergyVal.style.color = diff >= 0 ? '#10b981' : '#ef4444';

    let currentPacePerHour = elapsedHours > 0 ? currentEnergy / elapsedHours : 0;
    let projectedFinalEnergy = currentPacePerHour * totalHours;
    projectedEnergyVal.textContent = `${Math.round(projectedFinalEnergy).toLocaleString()} E`;
    projectedRankVal.textContent = `(到達予想: ${getRankForEnergy(projectedFinalEnergy)})`;

    const remainingHours = totalHours - elapsedHours;
    const remainingEnergy = targetEnergy - currentEnergy;
    if (remainingHours <= 0) {
      requiredPaceVal.textContent = '計測期間終了';
    } else if (remainingEnergy <= 0) {
      requiredPaceVal.textContent = '達成済み！';
    } else {
      const reqPace = remainingEnergy / remainingHours;
      requiredPaceVal.textContent = `${Math.round(reqPace).toLocaleString()} E/時間`;
    }

    // Render / Update Chart
    renderChart(startOfWeek, totalHours, elapsedHours, currentEnergy, targetEnergy, currentPacePerHour);
  }

  // Chart Rendering
  function renderChart(startOfWeek, totalHours, elapsedHours, currentEnergy, targetEnergy, currentPacePerHour) {
    const ctx = document.getElementById('progressChart').getContext('2d');

    const targetLineData = [
      { x: 0, y: 0 },
      { x: totalHours, y: targetEnergy }
    ];

    const currentPointData = [{ x: elapsedHours, y: currentEnergy }];

    const actualLineData = [
      { x: 0, y: 0 },
      { x: elapsedHours, y: currentEnergy }
    ];

    const projectionLineData = [
      { x: elapsedHours, y: currentEnergy },
      { x: totalHours, y: Math.round(currentPacePerHour * totalHours) }
    ];

    if (chartInstance) {
      chartInstance.destroy();
    }

    const days = ['月', '火', '水', '木', '金', '土', '日'];

    chartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        datasets: [
          {
            label: '目標ペース (線形)',
            data: targetLineData,
            borderColor: '#94a3b8',
            borderWidth: 2.5,
            borderDash: [6, 6],
            fill: false,
            pointRadius: 0,
            tension: 0
          },
          {
            label: '現在の実績',
            data: actualLineData,
            borderColor: '#2563eb',
            borderWidth: 3.5,
            fill: false,
            pointRadius: 0,
            tension: 0.1
          },
          {
            label: 'このまま推移 (予測)',
            data: projectionLineData,
            borderColor: '#38bdf8',
            borderWidth: 2,
            borderDash: [4, 4],
            fill: false,
            pointRadius: 0,
            tension: 0
          },
          {
            label: '現在地',
            data: currentPointData,
            backgroundColor: '#ef4444',
            borderColor: '#ffffff',
            borderWidth: 3,
            pointRadius: 8,
            pointHoverRadius: 10,
            showLine: false
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          mode: 'nearest',
          intersect: false
        },
        scales: {
          x: {
            type: 'linear',
            title: {
              display: true,
              text: '経過日時 (起点: 月曜 AM 04:00)',
              font: { family: 'Zen Maru Gothic', size: 12, weight: 'bold' },
              color: '#64748b'
            },
            min: 0,
            max: totalHours,
            ticks: {
              stepSize: 24,
              callback: function (value) {
                const tickDate = new Date(startOfWeek.getTime() + value * 60 * 60 * 1000);
                const dayIdx = tickDate.getDay();
                const dayName = days[(dayIdx + 6) % 7];
                const h = String(tickDate.getHours()).padStart(2, '0');
                const m = String(tickDate.getMinutes()).padStart(2, '0');
                return `${dayName} ${h}:${m}`;
              },
              font: { family: 'Zen Maru Gothic', size: 11 }
            },
            grid: {
              color: '#f1f5f9'
            }
          },
          y: {
            title: {
              display: true,
              text: '累積エナジー',
              font: { family: 'Zen Maru Gothic', size: 12, weight: 'bold' },
              color: '#64748b'
            },
            min: 0,
            ticks: {
              callback: function (value) {
                return value.toLocaleString() + ' E';
              },
              font: { family: 'Zen Maru Gothic', size: 11 }
            },
            grid: {
              color: '#f1f5f9'
            }
          }
        },
        plugins: {
          legend: {
            position: 'top',
            labels: {
              font: { family: 'Zen Maru Gothic', size: 12, weight: 'bold' },
              usePointStyle: true
            }
          },
          tooltip: {
            callbacks: {
              title: function (items) {
                const hoursVal = items[0].parsed.x;
                const pointDate = new Date(startOfWeek.getTime() + hoursVal * 60 * 60 * 1000);
                const dayName = days[(pointDate.getDay() + 6) % 7];
                const month = pointDate.getMonth() + 1;
                const date = pointDate.getDate();
                const h = String(pointDate.getHours()).padStart(2, '0');
                const m = String(pointDate.getMinutes()).padStart(2, '0');
                return `${month}/${date} (${dayName}) ${h}:${m}`;
              },
              label: function (context) {
                return `${context.dataset.label}: ${Math.round(context.parsed.y).toLocaleString()} E`;
              }
            }
          }
        }
      }
    });
  }

  // Event Listeners
  selectedFieldSelect.addEventListener('change', () => {
    initRankSelect();
    updateSimulation();
  });

  btnSetNow.addEventListener('click', () => {
    setDefaults(true);
    updateSimulation();
  });

  targetRankSelect.addEventListener('change', () => {
    if (targetRankSelect.value === 'custom') {
      customTargetEnergyInput.style.display = 'block';
    } else {
      customTargetEnergyInput.style.display = 'none';
    }
    updateSimulation();
  });

  customTargetEnergyInput.addEventListener('input', updateSimulation);
  currentDatetimeInput.addEventListener('change', updateSimulation);
  targetDatetimeInput.addEventListener('change', updateSimulation);
  currentEnergyInput.addEventListener('input', updateSimulation);

  // Initialize
  initFieldSelect();
  initRankSelect();
  setDefaults(true);
  updateSimulation();
});
