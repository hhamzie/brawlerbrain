import { bottlePrice, packPrice, packSize, priceFor } from './pricing.js';

const mission = document.createElement('dialog');
mission.id = 'mission';
mission.setAttribute('aria-labelledby', 'mission-title');
mission.innerHTML = `
  <div class="mission-heading">
    <div><span class="mission-label">Our Mission</span>
      <h2 id="mission-title">Beyond the Mat<span class="dot">.</span></h2>
    </div>
    <button class="close" aria-label="Close mission" autofocus>×</button>
  </div>
  <div class="mission-copy">
    <p class="mission-lead">As fighters, we train to protect our heads on the mat. <span>But taking care of our brains shouldn’t stop when we leave the gym.</span></p>
    <div class="mission-story">
      <p>The cumulative effects of repeated head impacts are a reality of combat sports. Like many of you, we love what we do, but we also want to enjoy the sport responsibly and prioritize our brain health over the long term.</p>
      <p>That’s why we founded <b>Brawler Brain.</b></p>
      <p>We set out to create a straightforward daily brain health supplement designed specifically for fighters. Our mission is simple. We want to make effective, affordable brain health supplementation accessible to everyone who steps onto the mat, into the ring, or inside the cage.</p>
      <p>Between us, we’ve trained in Combat Sambo, Muay Thai, BJJ, and HEMA. While our backgrounds are diverse, our goal is the same.</p>
    </div>
    <p class="mission-goal">To support fighters of every discipline, at every level, for the long run.</p>
    <p class="mission-names"><em>Michael Benfield &amp; Hamzeh Hammad</em></p>
    <small class="mission-role">Cofounders, Brawler Brain</small>
  </div>`;
document.body.append(mission);
for (const opener of document.querySelectorAll('[aria-controls="mission"]')) {
  opener.addEventListener('click', () => {
    mission.showModal();
    mission.scrollTop = 0;
  });
}
mission.querySelector('.close').addEventListener('click', () => mission.close());
mission.addEventListener('click', event => {
  if (event.target === mission) mission.close();
});

// Native lazy loading can fetch the whole ingredient list at the top of the page.
const nearby = document.querySelectorAll('img[data-near]');
if (nearby.length) {
  const observer = 'IntersectionObserver' in window && new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.src = entry.target.dataset.near;
      observer.unobserve(entry.target);
    }
  }, { rootMargin: '200px 0px' });
  for (const image of nearby) {
    if (observer) observer.observe(image);
    else image.src = image.dataset.near;
  }
}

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
const plan = 'once';
const limit = 200;
const choices = document.querySelectorAll('input[name="pack"]');
const confirmBag = document.querySelector('.plan-change');
const add = document.querySelector('.add');
const picker = document.querySelector('#pick-quantity');
const shopLinks = document.querySelectorAll('.shop-link');
let savedId = '';
let size = 1;
let pick = 1;
let saved = 0;
let quantity = 0;

const productPhoto = document.querySelector('.art, .packshot');
const packPhoto = productPhoto.querySelector('.three-pack');
const thumbnail = bag.querySelector('.thumbnail');
const bottlePhoto = productPhoto.querySelector('.bottle').cloneNode(true);
bottlePhoto.querySelector('img').removeAttribute('fetchpriority');
const packThumbnail = packPhoto.cloneNode();
thumbnail.append(bottlePhoto, packThumbnail);

// A hidden clone can still fetch a lazy image. Assign the URL only when needed.
function showPack(container, image, selected) {
  if (selected && !image.src) image.src = image.dataset.src;
  container.classList.toggle('is-pack', selected);
}
for (const item of document.querySelectorAll('summary')) {
  item.insertAdjacentHTML('beforeend', '<svg class="icon" aria-hidden="true"><use href="assets/icons.svg#plus"/></svg>');
}

function isSaved() {
  return validId(savedId) && quantity === saved;
}

// The product picker counts packs. The bag counts bottles, even for mixed orders.
function selectCount(count) {
  const remaining = Math.floor((limit - quantity) / size);
  pick = Math.min(remaining, Math.max(1, count));
  const bottles = pick * size;
  const bundle = size === packSize;
  showPack(productPhoto, packPhoto, bundle);
  for (const link of shopLinks) link.href = 'shop.html?pack=' + size;
  const supply = bottles || size;
  document.querySelector('#supply').textContent = supply * 60 + ' softgels · ' + supply * 30 + ' days';
  if (!add) return;
  if (picker) {
    productPhoto.querySelector('.zoom').setAttribute('aria-label',
      bundle ? 'Enlarge the pack of 3 and bottle labels' : 'Enlarge both bottle labels');
    const unit = bundle ? 'pack of 3' : 'bottle';
    const units = bundle ? 'packs of 3' : 'bottles';
    picker.textContent = pick;
    picker.setAttribute('aria-label', units);
    picker.parentElement.setAttribute('aria-label', 'Number of ' + units);
    const less = document.querySelector('#pick-less');
    const more = document.querySelector('#pick-more');
    less.setAttribute('aria-label', 'One fewer ' + unit);
    more.setAttribute('aria-label', 'One more ' + unit);
    less.disabled = pick <= 1;
    more.disabled = pick >= remaining;
  }
  const before = priceFor(quantity);
  const after = priceFor(quantity + bottles);
  const discount = document.querySelector('#pack-discount');
  discount.hidden = bundle || after.savings === before.savings;
  discount.textContent = discount.hidden ? '' : 'Bundle savings applied · $' + (after.savings - before.savings) + ' off';
  const unitPrice = document.querySelector('#unit-price');
  if (unitPrice) {
    const mixed = !discount.hidden && bottles % packSize !== 0;
    const perBottle = supply % packSize === 0 ? packPrice / packSize : bottlePrice;
    unitPrice.textContent = '$' + (mixed ? after.total : perBottle);
    unitPrice.nextElementSibling.textContent = mixed ? 'for ' + (quantity + bottles) + ' bottles in total' : 'per bottle';
  }
  add.disabled = !pick;
  add.querySelector('.add-total').textContent = pick
    ? '$' + (after.total - before.total)
    : quantity === limit ? 'Bag full' : 'No room for 3';
}

function render(count) {
  revision++;
  pendingSave?.abort();
  pendingSave = null;
  saveButton.disabled = false;
  linkField.hidden = true;
  bag.querySelector('#bag-notice').hidden = true;
  quantity = count;
  const { packs, singles, total, savings } = priceFor(count);
  showPack(thumbnail, packThumbnail, packs > 0);
  const badge = trigger.querySelector('#count');
  badge.textContent = count;
  badge.classList.toggle('is-empty', count === 0);
  trigger.setAttribute('aria-label', 'Open bag, ' + count + (count === 1 ? ' bottle' : ' bottles'));
  bag.querySelector('#empty').hidden = count !== 0;
  bag.querySelector('#order').hidden = count === 0;
  bag.querySelector('#quantity').textContent = count;
  bag.querySelector('#less').disabled = count <= 1;
  bag.querySelector('#more').disabled = count >= limit;
  const lines = [];
  if (packs) lines.push((packs === 1 ? '3 bottles' : packs + ' packs of 3') + ' · $' + packPrice / packSize + ' per bottle');
  if (singles) lines.push(singles === 1 ? '1 bottle · $' + bottlePrice : singles + ' bottles · $' + bottlePrice + ' each');
  bag.querySelector('#bottle-price').textContent = lines.join('\n');
  bag.querySelector('#total').textContent = '$' + total;
  const savedAmount = bag.querySelector('#savings');
  savedAmount.hidden = !savings;
  savedAmount.textContent = savings ? 'You save $' + savings : '';
  bag.querySelector('#review-plan').textContent = count + (count === 1 ? ' bottle' : ' bottles') + ' · Single purchase';
  saveButton.textContent = isSaved() ? 'Copy bag link' : 'Save bag';
  bagStatus.textContent = count && isSaved() ? 'Bag saved. No order has been placed.' : '';
  selectCount(pick);
}

function storedCount(storage) {
  const type = storage.getItem(key + ':plan');
  if (type && type !== plan) {
    for (const suffix of ['', ':plan', ':id']) storage.removeItem(key + suffix);
    return 0;
  }
  const count = Number(storage.getItem(key));
  return Number.isInteger(count) && count > 0 && count <= limit ? count : 0;
}

function restorePage() {
  let draft = 0;
  try {
    saved = storedCount(localStorage);
    savedId = saved ? localStorage.getItem(key + ':id') : '';
  } catch { /* Session storage can still be available. */ }
  try { draft = storedCount(sessionStorage); } catch { /* The bag still works on this page. */ }
  const pack = history.state?.pack ?? new URLSearchParams(location.search).get('pack');
  size = pack === String(packSize) ? packSize : 1;
  for (const option of choices) option.checked = Number(option.value) === size;
  pick = 1;
  render(draft || saved);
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

// Keep only a browser cache of the last saved bottle count. The link can open it anywhere.
const bagService = 'https://brawlerbrain-orders.onrender.com/api/bags';
const saveButton = bag.querySelector('#save');
const linkField = bag.querySelector('#bag-link');
const bagStatus = bag.querySelector('#status');
let pendingSave;
let revision = 0;
const validId = id => typeof id === 'string' && /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(id);

function remember(count, id = '') {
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
  if (response.status === 410 && path === '/open') return null;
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
    if (before !== revision || !bag.open) return;
    if (!savedBag || savedBag.plan !== plan) {
      notice.textContent = 'This offer has ended. Choose one bottle or three.';
      return;
    }
    const count = savedBag.quantity;
    if (!Number.isInteger(count) || count < 1 || count > limit) throw Error();
    notice.hidden = true;
    const take = () => {
      remember(count, id);
      selectCount(1);
    };
    if (quantity && quantity !== count) {
      confirmBag.querySelector('#change-detail').textContent =
        'Replace your current bag with ' + count + (count === 1 ? ' bottle' : ' bottles') +
        ' for $' + priceFor(count).total + '?';
      confirmBag.returnValue = '';
      confirmBag.addEventListener('close', () => {
        if (confirmBag.returnValue === 'apply') take();
      }, { once: true });
      confirmBag.showModal();
    } else take();
    history.replaceState(null, '', location.pathname + location.search);
  } catch {
    if (before === revision) notice.textContent = 'Couldn’t open the saved bag. Reload to try again.';
  }
}

for (const option of choices) {
  option.addEventListener('change', () => {
    // Back navigation must restore the same photo, price and quantity as the radio.
    history.replaceState({ ...history.state, pack: option.value }, '');
    size = Number(option.value);
    selectCount(1);
  });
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
  remember(0);
  bag.querySelector('#empty a').focus();
});
saveButton.addEventListener('click', saveBag);

// Review the same bag without placing an order or collecting payment details.
const review = bag.querySelector('#review');
const editBag = bag.querySelector('#edit-bag');
function showReview(open) {
  bag.querySelector('#bag-title').textContent = open ? 'Checkout preview' : 'Your bag';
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

add?.addEventListener('click', () => {
  if (!pick) return;
  update(quantity + size * pick);
  selectCount(1);
  bag.showModal();
});
if (picker) {
  document.querySelector('#pick-less').addEventListener('click', () => selectCount(pick - 1));
  document.querySelector('#pick-more').addEventListener('click', () => selectCount(pick + 1));

  const lightbox = document.querySelector('.lightbox');
  productPhoto.querySelector('.zoom').addEventListener('click', () => {
    const views = [...productPhoto.querySelectorAll('.front-view, .back-view')];
    const bundle = size === packSize;
    if (bundle) views.unshift(packPhoto);
    lightbox.setAttribute('aria-label', bundle ? 'Enlarged pack of 3 and bottle labels' : 'Enlarged bottle labels');
    lightbox.querySelector('.enlarged').replaceChildren(...views.map(view => view.cloneNode(true)));
    lightbox.showModal();
    lightbox.scrollTop = 0;
  });
  lightbox.querySelector('.close').addEventListener('click', () => lightbox.close());
}
