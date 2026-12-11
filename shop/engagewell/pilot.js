(() => {
  'use strict';
  const scenarios = {
    office: [
      ['Appointment reminder', 'Demo adult patient has a routine appointment tomorrow.', 'This is the office scheduling team. Please confirm your upcoming appointment using the approved office contact method.', 'Confirmed', 'Schedule a callback'],
      ['Missed appointment', 'Demo adult patient did not attend a scheduled visit.', 'We noticed you missed a scheduled visit. Please contact the office if you would like help rescheduling.', 'Reschedule requested', 'Office scheduling team'],
      ['Referral follow-up', 'Demo adult patient has an open staff-approved referral task.', 'Please contact your care team for assistance with your referral.', 'Follow-up requested', 'Referral coordinator'],
      ['Routine recall', 'Demo adult patient has a staff-approved routine recall.', 'Your office has a routine follow-up reminder. Please contact the office for scheduling.', 'Confirmed', 'Office scheduling team']
    ],
    autism: [
      ['Caregiver onboarding', 'Demo authorized adult caregiver is new to the family program.', 'Welcome. Your family coordinator can help you find available resources and explain the next steps.', 'Resources requested', 'Family coordinator'],
      ['Therapy reminder', 'Demo authorized caregiver has a scheduled therapy visit.', 'This is a reminder about your scheduled visit. Please contact the therapy office if you need to make changes.', 'Confirmed', 'Therapy scheduling team'],
      ['Caregiver education', 'Demo caregiver has opted in to educational updates.', 'New educational resources are available. Please visit the MEDTells family resource library when convenient.', 'Resources requested', 'Family support team'],
      ['Family support inquiry', 'Demo caregiver asks about available membership support.', 'Please contact the family support team to learn about eligibility and available resources. Participation is not guaranteed.', 'Follow-up requested', 'Family support coordinator']
    ]
  };
  const $ = id => document.getElementById(id);
  const form = $('pilot-form');
  if (!form) return;
  let phase = 'draft';
  const program = $('pilot-program'), scenario = $('pilot-scenario'), channel = $('pilot-channel'), consent = $('pilot-consent'), approve = $('pilot-approve'), simulate = $('pilot-simulate'), output = $('pilot-output');
  function setStatus(s) { $('pilot-status').textContent = s; }
  function reset() {
    phase = 'draft'; consent.checked = false; approve.disabled = true; simulate.disabled = true;
    const item = scenarios[program.value][Number(scenario.value)] || scenarios[program.value][0];
    $('pilot-context').textContent = item[1];
    $('pilot-message').textContent = item[2];
    $('pilot-result').textContent = 'No simulated outreach yet.';
    setStatus('Draft · synthetic example only');
  }
  function populate() {
    scenario.replaceChildren(...scenarios[program.value].map((item,i) => { const o = document.createElement('option'); o.value = String(i); o.textContent = item[0]; return o; }));
    reset();
  }
  program.addEventListener('change', populate);
  scenario.addEventListener('change', reset);
  channel.addEventListener('change', reset);
  consent.addEventListener('change', () => {
    phase = consent.checked ? 'review' : 'draft';
    approve.disabled = !consent.checked; simulate.disabled = true;
    $('pilot-result').textContent = 'No simulated outreach yet.';
    setStatus(consent.checked ? 'Ready for simulated staff review' : 'Draft · consent not confirmed');
  });
  approve.addEventListener('click', () => {
    if (!consent.checked || phase !== 'review') return;
    phase = 'approved'; approve.disabled = true; simulate.disabled = false;
    setStatus('Simulated staff approval recorded');
  });
  simulate.addEventListener('click', () => {
    if (!consent.checked || phase !== 'approved') return;
    phase = 'complete'; simulate.disabled = true;
    const item = scenarios[program.value][Number(scenario.value)];
    $('pilot-result').textContent = 'Simulated ' + channel.options[channel.selectedIndex].text + ' outcome: ' + item[3] + '. Route any follow-up to: ' + item[4] + '. No actual contact was made.';
    setStatus('Simulation complete · no transmission');
  });
  $('pilot-reset').addEventListener('click', () => { program.value = 'office'; channel.value = 'voice'; populate(); });
  form.addEventListener('submit', e => e.preventDefault());
  populate();
  output.hidden = false;
})();
