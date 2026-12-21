// On phones, keep Shop and the bag within reach while the other links fold away.
const phone = matchMedia('(max-width: 760px)');
const menu = document.querySelector('.menu-toggle');
const links = document.querySelector('#menu-links');
const trigger = document.querySelector('.bag');
function closeMenu() {
  if (menu.getAttribute('aria-expanded') === 'true') menu.setAttribute('aria-expanded', 'false');
}
function layoutMenu() {
  closeMenu();
  if (phone.matches) menu.before(trigger);
  else links.after(trigger);
}
layoutMenu();
menu.hidden = false;
menu.addEventListener('click', () => {
  menu.setAttribute('aria-expanded', String(menu.getAttribute('aria-expanded') !== 'true'));
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menu.focus();
  }
});
document.addEventListener('click', event => {
  if (!menu.contains(event.target)) closeMenu();
});
document.addEventListener('focusin', event => {
  if (!links.contains(event.target) && event.target !== menu) closeMenu();
});
phone.addEventListener('change', layoutMenu);

// Keep research visible by default without JavaScript and at desktop sizes.
for (const [index, row] of document.querySelectorAll('.ingredients li').entries()) {
  const title = row.querySelector('h3');
  const study = row.querySelector('p:last-child');
  const toggle = document.createElement('button');
  toggle.textContent = title.textContent;
  study.id = 'study-' + index;
  toggle.setAttribute('aria-controls', study.id);
  toggle.setAttribute('aria-expanded', 'false');
  toggle.addEventListener('click', () => {
    study.hidden = !study.hidden;
    toggle.setAttribute('aria-expanded', String(!study.hidden));
  });
  function fitIngredient() {
    if (phone.matches) {
      title.replaceChildren(toggle);
      study.hidden = toggle.getAttribute('aria-expanded') === 'false';
    } else {
      if (toggle.isConnected) title.replaceChildren(toggle.textContent);
      study.hidden = false;
    }
  }
  fitIngredient();
  phone.addEventListener('change', fitIngredient);
}

// Keep unsaved changes in this tab. A saved link restores a bag across devices.
const bag = document.querySelector('dialog[aria-labelledby="bag-title"]');
const key = 'brawler-brain:bag:v1';
const prices = { once: 50, monthly: 45 };
const limit = 200;
const cadence = bag.querySelectorAll('input[name="cadence"]');
const plans = document.querySelectorAll('input[name="plan"]');
const confirmPlan = document.querySelector('.plan-change');
let previewPlan = 'once';
let savedId = '';
let savedPlan = 'once';
let plan = 'once';

function setPlan(value) {
  plan = value === 'monthly' ? 'monthly' : 'once';
  for (const option of cadence) option.checked = option.value === plan;
  previewPlan = plan;
  for (const option of plans) option.checked = option.value === plan;
}

function isSaved() {
  return validId(savedId) && quantity === saved && plan === savedPlan;
}
const add = document.querySelector('.add');
const picker = document.querySelector('#pick-quantity');
const productLink = document.querySelector('.buy-meta a');
let pick = 1;
let saved = 0;
let quantity = 0;

const thumbnail = document.querySelector('.bottle').cloneNode(true);
thumbnail.querySelector('img').removeAttribute('fetchpriority');
bag.querySelector('.thumbnail').append(thumbnail);
for (const item of document.querySelectorAll('summary')) {
  item.insertAdjacentHTML('beforeend', '<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#plus"/></svg>');
}

function selectCount(count) {
  pick = quantity === limit ? 0 : Math.max(1, Math.min(count, limit - quantity));
  if (productLink) productLink.href = 'shop.html?plan=' + previewPlan;
  if (picker) {
    picker.textContent = pick;
    document.querySelector('#pick-less').disabled = pick <= 1;
    document.querySelector('#pick-more').disabled = pick + quantity >= limit;
    document.querySelector('#unit-price').textContent = '$' + prices[previewPlan];
  }
  add.disabled = quantity === limit;
  add.querySelector('.add-total').textContent = pick
    ? '$' + prices[previewPlan] * pick + (previewPlan === 'monthly' ? '/mo' : '')
    : 'Bag full';
}

function render(count) {
  revision++;
  pendingSave?.abort();
  pendingSave = null;
  saveButton.disabled = false;
  linkField.hidden = true;
  bag.querySelector('#bag-notice').hidden = true;
  quantity = count;
  const price = prices[plan];
  const monthly = plan === 'monthly';
  const badge = trigger.querySelector('#count');
  badge.textContent = count;
  badge.classList.toggle('is-empty', count === 0);
  trigger.setAttribute('aria-label', 'Open bag, ' + count + (count === 1 ? ' bottle' : ' bottles'));
  bag.querySelector('#empty').hidden = count !== 0;
  bag.querySelector('#order').hidden = count === 0;
  bag.querySelector('#quantity').textContent = count;
  bag.querySelector('#less').disabled = count <= 1;
  bag.querySelector('#more').disabled = count >= limit;
  bag.querySelector('#bottle-price').textContent = '$' + price + ' per bottle';
  bag.querySelector('#total').textContent = '$' + count * price + (monthly ? ' / month' : '');
  const savings = bag.querySelector('#savings');
  savings.hidden = !monthly;
  savings.textContent = monthly ? 'You save $' + count * (prices.once - price) + ' per month' : '';
  bag.querySelector('#review-plan').textContent = count + (count === 1 ? ' bottle' : ' bottles') +
    (monthly ? ' every month' : ' · One-time purchase');
  saveButton.textContent = isSaved() ? 'Copy bag link' : 'Save bag';
  bagStatus.textContent = count && isSaved() ? 'Bag saved. No order has been placed.' : '';
  selectCount(pick);
}

function restore() {
  try {
    savedId = localStorage.getItem(key + ':id') || '';
    const stored = Number(localStorage.getItem(key));
    saved = Number.isInteger(stored) && stored > 0 && stored <= limit ? stored : 0;
    savedPlan = localStorage.getItem(key + ':plan') === 'monthly' ? 'monthly' : 'once';
    const draft = Number(sessionStorage.getItem(key));
    setPlan(sessionStorage.getItem(key + ':plan') || savedPlan);
    render(Number.isInteger(draft) && draft > 0 && draft <= limit ? draft : saved);
  } catch { setPlan(savedPlan); render(saved); }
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

// Keep only a browser cache of the last saved plan. The link can open it anywhere.
const bagService = 'https://brawlerbrain-orders.onrender.com/api/bags';
const saveButton = bag.querySelector('#save');
const linkField = bag.querySelector('#bag-link');
const bagStatus = bag.querySelector('#status');
let pendingSave;
let revision = 0;
const validId = id => typeof id === 'string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);

function remember(count, id = '') {
  savedPlan = plan;
  saved = count;
  savedId = id;
  try {
    for (const [suffix, value] of [['', String(count)], [':plan', plan], [':id', id]]) {
      if (count) localStorage.setItem(key + suffix, value);
      else localStorage.removeItem(key + suffix);
    }
  } catch { /* The link also works with browser storage disabled. */ }
  update(count);
}

async function bagRequest(path, data, signal) {
  const response = await fetch(bagService + path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data), credentials: 'omit', referrerPolicy: 'no-referrer', signal
  });
  if (!response.ok) throw Error('Bag unavailable');
  return response.json();
}

async function saveBag() {
  if (pendingSave || !quantity) return;
  if (isSaved()) {
    const url = 'https://brawlerbrain.com/shop.html#bag=' + savedId;
    try {
      await navigator.clipboard.writeText(url);
      bagStatus.textContent = 'Bag link copied.';
    } catch {
      linkField.value = url;
      linkField.hidden = false;
      linkField.select();
      bagStatus.textContent = 'Copy this link to reopen your bag.';
    }
    return;
  }
  const controller = new AbortController();
  pendingSave = controller;
  saveButton.disabled = true;
  saveButton.textContent = 'Saving bag…';
  bagStatus.textContent = '';
  const delay = setTimeout(() => {
    if (pendingSave === controller) bagStatus.textContent = 'Connecting to the store. Your bag is safe.';
  }, 3500);
  const timeout = setTimeout(() => controller.abort(), 90000);
  try {
    const { id } = await bagRequest('', { plan, quantity }, controller.signal);
    if (!validId(id)) throw Error('Invalid bag');
    if (pendingSave !== controller) return;
    pendingSave = null;
    remember(quantity, id);
  } catch {
    if (pendingSave !== controller) return;
    saveButton.textContent = 'Try saving again';
    bagStatus.textContent = 'Couldn’t save your bag. Your selections are unchanged.';
  } finally {
    clearTimeout(delay);
    clearTimeout(timeout);
    if (pendingSave === controller) pendingSave = null;
    saveButton.disabled = Boolean(pendingSave);
  }
}

async function openBagLink(id) {
  if (!validId(id)) return;
  const before = revision;
  const notice = bag.querySelector('#bag-notice');
  notice.hidden = false;
  notice.textContent = 'Opening saved bag…';
  bag.showModal();
  try {
    const savedBag = await bagRequest('/open', { id }, AbortSignal.timeout(90000));
    const { plan: selected, quantity: count } = savedBag;
    if (before !== revision || !bag.open) return;
    if (!['once','monthly'].includes(selected) || !Number.isInteger(count) || count < 1 || count > limit) throw Error();
    notice.hidden = true;
    const take = () => {
      setPlan(selected);
      remember(count, id);
      selectCount(1);
    };
    if (quantity && (quantity !== count || plan !== selected)) {
      confirmPlan.querySelector('#change-detail').textContent =
        'Replace your current bag with ' + count + (count === 1 ? ' bottle' : ' bottles') +
        ' for $' + prices[selected] * count + (selected === 'monthly' ? ' per month?' : ' once?');
      confirmPlan.querySelector('#apply-plan').textContent = 'Open saved bag';
      confirmPlan.returnValue = '';
      confirmPlan.addEventListener('close', () => {
        if (confirmPlan.returnValue === 'apply') take();
      }, { once: true });
      confirmPlan.showModal();
    } else take();
    history.replaceState(null, '', location.pathname + location.search);
  } catch {
    if (before === revision) notice.textContent = 'Couldn’t open the saved bag. Reload to try again.';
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
function restorePage() {
  restore();
  // Following a plan from the homepage changes the comparison, never the bag.
  const selected = new URLSearchParams(location.search).get('plan');
  if (picker && ['monthly', 'once'].includes(selected) && !location.hash.startsWith('#bag=')) {
    previewPlan = selected;
    for (const option of plans) option.checked = option.value === selected;
    selectCount(1);
  }
}
restorePage();
if (location.hash.startsWith('#bag=')) openBagLink(location.hash.slice(5));
window.addEventListener('pageshow', event => { if (event.persisted) restorePage(); });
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
  remember(0);
  bag.querySelector('#empty a').focus();
});
saveButton.addEventListener('click', saveBag);

// Review the same bag without placing an order or collecting payment details.
const review = bag.querySelector('#review');
const editBag = bag.querySelector('#edit-bag');
function showReview(open) {
  bag.querySelector('#bag-title').textContent = open ? 'Checkout preview' : 'Your bag';
  bag.querySelector('.cadence').hidden = open;
  bag.querySelector('.controls').hidden = open;
  bag.querySelector('.bag-next').hidden = open;
  bag.querySelector('#review-plan').hidden = !open;
  bag.querySelector('#review-details').hidden = !open;
  bag.scrollTop = 0;
}
review.addEventListener('click', () => {
  showReview(true);
  editBag.focus({ preventScroll: true });
});
editBag.addEventListener('click', () => {
  showReview(false);
  review.focus();
});
bag.addEventListener('close', () => showReview(false));

add.addEventListener('click', () => changePlan(previewPlan, pick));
if (picker) {
  document.querySelector('#pick-less').addEventListener('click', () => selectCount(pick - 1));
  document.querySelector('#pick-more').addEventListener('click', () => selectCount(pick + 1));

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
