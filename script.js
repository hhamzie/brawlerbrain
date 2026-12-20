// Keep a draft while moving between pages. Only Save writes a lasting bag.
const bag = document.querySelector('dialog[aria-labelledby="bag-title"]');
const trigger = document.querySelector('.bag');
const key = 'brawler-brain:bag:v1';
const prices = { once: 50, monthly: 45 };
const limit = 200;
const cadence = bag.querySelectorAll('input[name="cadence"]');
const plans = document.querySelectorAll('input[name="plan"]');
const confirmPlan = document.querySelector('.plan-change');
let previewPlan = 'once';
let savedPlan = 'once';
let plan = 'once';

function setPlan(value) {
  plan = value === 'monthly' ? 'monthly' : 'once';
  for (const option of cadence) option.checked = option.value === plan;
  previewPlan = plan;
  for (const option of plans) option.checked = option.value === plan;
}

function isSaved() {
  return quantity === saved && plan === savedPlan;
}
const add = document.querySelector('.add');
let pick = 1;
let saved = 0;
let quantity = 0;

const launchAlert = document.querySelector('#launch');
for (const button of document.querySelectorAll('[aria-controls="launch"]')) {
  button.addEventListener('click', () => launchAlert.showModal());
}

const thumbnail = document.querySelector('.bottle').cloneNode(true);
thumbnail.querySelector('img').removeAttribute('fetchpriority');
bag.querySelector('.thumbnail').append(thumbnail);
for (const item of document.querySelectorAll('summary')) {
  item.insertAdjacentHTML('beforeend', '<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#plus"/></svg>');
}

function selectCount(count) {
  pick = quantity === limit ? 0 : Math.max(1, Math.min(count, limit - quantity));
  document.querySelector('#pick-quantity').textContent = pick;
  document.querySelector('#pick-less').disabled = pick <= 1;
  document.querySelector('#pick-more').disabled = pick + quantity >= limit;
  add.disabled = quantity === limit;
  add.querySelector('.add-total').textContent = '$' + prices[previewPlan] * pick + (previewPlan === 'monthly' ? '/mo' : '');
}

function render(count) {
  quantity = count;
  const price = prices[plan];
  const monthly = plan === 'monthly';
  trigger.querySelector('#count').textContent = count;
  trigger.setAttribute('aria-label', 'Open bag, ' + count + (count === 1 ? ' bottle' : ' bottles'));
  bag.querySelector('#empty').hidden = count !== 0;
  bag.querySelector('#order').hidden = count === 0;
  bag.querySelector('#quantity').textContent = count;
  bag.querySelector('#less').disabled = count <= 1;
  bag.querySelector('#more').disabled = count >= limit;
  bag.querySelector('#bottle-price').textContent = '$' + price + ' per bottle';
  bag.querySelector('#total').textContent = '$' + count * price + (monthly ? ' / month' : '');
  bag.querySelector('.subtotal span').textContent = monthly ? 'Total' : 'Subtotal';
  bag.querySelector('#save').textContent = isSaved() ? 'Continue shopping' : 'Save plan on this device';
  bag.querySelector('#status').textContent = count && isSaved() ? 'Plan saved on this device.' : '';
  if (add) selectCount(pick);
}

function restore() {
  try {
    const stored = Number(localStorage.getItem(key));
    saved = Number.isInteger(stored) && stored > 0 && stored <= limit ? stored : 0;
    savedPlan = localStorage.getItem(key + ':plan') === 'monthly' ? 'monthly' : 'once';
    const draft = Number(sessionStorage.getItem(key));
    setPlan(sessionStorage.getItem(key + ':plan') || savedPlan);
    render(Number.isInteger(draft) && draft > 0 && draft <= limit ? draft : saved);
  } catch { render(quantity); }
}

function update(count) {
  render(count);
  try {
    if (!count || isSaved()) {
      sessionStorage.removeItem(key);
      sessionStorage.removeItem(key + ':plan');
    } else {
      sessionStorage.setItem(key, String(count));
      sessionStorage.setItem(key + ':plan', plan);
    }
  } catch { /* The bag still works on this page. */ }
}

function save(count) {
  try {
    if (count) localStorage.setItem(key, String(count));
    else localStorage.removeItem(key);
    if (count) localStorage.setItem(key + ':plan', plan);
    else localStorage.removeItem(key + ':plan');
    savedPlan = plan;
    saved = count;
    update(count);
  } catch {
    if (!count) update(0);
    bag.querySelector('#status').textContent = 'Storage is blocked. Your changes only last on this page.';
  }
}

// Product-page comparisons never edit the bag. Confirm a switch for the entire
// bag, including any new bottles, before touching the draft or saved plan.
function changePlan(nextPlan, extra = 0) {
  const count = quantity + extra;
  function apply() {
    setPlan(nextPlan);
    update(count);
    if (extra) {
      selectCount(1);
      bag.showModal();
    }
  }
  if (!quantity || plan === nextPlan) {
    apply();
    return;
  }

  const describe = (value, n) => {
    const bottles = n === 1 ? '1 bottle' : n + ' bottles';
    const price = '$' + prices[value] * n;
    return bottles + ' for ' + price + (value === 'monthly' ? ' per month' : ' once');
  };
  const action = extra ? 'Adding ' + extra + (extra === 1 ? ' bottle' : ' bottles') + ' will change' : 'This will change';
  confirmPlan.querySelector('#change-detail').textContent =
    action + ' your whole bag from ' + describe(plan, quantity) + ' to ' + describe(nextPlan, count) + '.';
  confirmPlan.querySelector('#apply-plan').textContent = extra ? 'Switch plan and add' : 'Switch plan';
  confirmPlan.returnValue = '';
  confirmPlan.addEventListener('close', () => {
    if (confirmPlan.returnValue === 'apply') apply();
    if (!extra) bag.querySelector('.cadence :checked').focus();
  }, { once: true });
  confirmPlan.showModal();
}

for (const option of plans) {
  option.addEventListener('change', () => {
    previewPlan = option.value;
    selectCount(pick);
  });
}
for (const option of cadence) {
  option.addEventListener('change', () => {
    // Keep the current selection until the whole-bag switch is confirmed.
    for (const choice of cadence) choice.checked = choice.value === plan;
    changePlan(option.value);
  });
}
restore();
window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
trigger.addEventListener('click', () => bag.showModal());
bag.querySelector('.close').addEventListener('click', () => bag.close());
bag.querySelector('#empty a').addEventListener('click', () => bag.close());
bag.addEventListener('click', event => {
  if (event.target === bag && event.clientX < bag.getBoundingClientRect().left) bag.close();
});
bag.querySelector('#less').addEventListener('click', () => update(quantity - 1));
bag.querySelector('#more').addEventListener('click', () => update(quantity + 1));
bag.querySelector('#remove').addEventListener('click', () => {
  setPlan("once");
  save(0);
  bag.querySelector('#empty a').focus();
});
bag.querySelector('#save').addEventListener('click', () => {
  if (isSaved()) bag.close();
  else save(quantity);
});

if (add) {
  document.querySelector('#pick-less').addEventListener('click', () => selectCount(pick - 1));
  document.querySelector('#pick-more').addEventListener('click', () => selectCount(pick + 1));
  add.addEventListener('click', () => changePlan(previewPlan, pick));

  const stage = document.querySelector('.packshot');
  const lightbox = document.querySelector('.lightbox');
  stage.querySelector('.zoom').addEventListener('click', () => {
    const views = [...stage.querySelectorAll('.front-view, .back-view')];
    lightbox.querySelector('.enlarged').replaceChildren(...views.map(view => view.cloneNode(true)));
    lightbox.showModal();
    lightbox.scrollTop = 0;
  });
  lightbox.querySelector('.close').addEventListener('click', () => lightbox.close());
}
