// The same pack artwork and bag are used on both pages.
const frontLabel = `<div class="label" aria-hidden="true">
              <svg class="wrap-art" viewBox="0 0 400 400" preserveAspectRatio="none">
                <path fill="#ff78a5" d="M0 0H400V400H0Z"/>
                <path fill="#fff7ea" d="M0 63Q101 -5 329 14L400 20V265Q128 293 0 335Z"/>
                <path fill="#fff7ea" d="M0 37L155 8 0 53ZM400 278L325 286 400 296Z"/>
                <path fill="#38102d" d="M0 293Q87 265 400 262V400H0Z"/>
                <path fill="#38102d" d="M0 275L138 270 0 306ZM400 247L249 266 400 273Z"/>
                <path fill="#ff78a5" d="M0 388L105 399H0ZM400 359L310 388 400 378Z"/>
                <g color="#ec427e"><use href="assets/icons.svg#shine" x="53" y="73" width="24" height="29"/><use href="assets/icons.svg#shine" x="323" y="39" width="21" height="27"/></g>
              </svg>
              <svg class="label-face" viewBox="72 74 1060 736"><use href="assets/brawler-brain.svg#mascot"/></svg>
              <svg class="label-type" viewBox="68 860 1064 128"><use href="assets/brawler-brain.svg#wordmark"/></svg>
              <div class="label-desc">The Brain Health<br>Supplement for Fighters</div>
              <div class="label-count">Dietary supplement <svg class="icon" aria-hidden="true"><use href="assets/icons.svg#shine"/></svg> 60 softgels</div>
            </div>`;
for (const bottle of document.querySelectorAll('.bottle:not(.back)')) {
  bottle.insertAdjacentHTML('beforeend', frontLabel);
}
document.body.insertAdjacentHTML('beforeend', `
  <dialog aria-labelledby="bag-title">
    <div class="drawer">
      <div class="line">
        <h2 id="bag-title">Your bag</h2>
        <button class="close" aria-label="Close bag" autofocus><svg class="icon" aria-hidden="true"><use href="assets/icons.svg#close"/></svg></button>
      </div>
      <p id="bag-notice" role="status" hidden></p>
      <div id="empty">
        <span class="fighter bag-art">
          <svg class="motion-ink" viewBox="0 0 960 640" aria-hidden="true"><use href="assets/brawler-brain.svg#strike-kick-finish"/></svg>
          <img src="assets/fighters/kick-finish.webp" width="960" height="640" loading="lazy" alt="The boxer reels as the Muay Thai fighter lands a high roundhouse kick to his jaw.">
          <svg viewBox="0 0 960 640" aria-hidden="true"><use href="assets/brawler-brain.svg#kit-kick-finish"/></svg>
        </span>
        <p>Your bag is empty.</p>
        <a class="cta" href="shop.html">Shop Brawler Brain</a>
      </div>
      <div id="order" hidden>
        <div class="product">
          <div class="thumbnail" aria-hidden="true"></div>
          <div>
            <h3>Brawler Brain</h3>
            <p>60 softgels · <span id="bottle-price"></span></p>
            <p id="review-plan" hidden></p>
            <fieldset class="cadence">
              <legend>Delivery for all bottles</legend>
              <label><input type="radio" name="cadence" value="once">Buy once</label>
              <label><input type="radio" name="cadence" value="monthly">Monthly</label>
            </fieldset>
            <div class="controls">
              <div class="stepper" role="group" aria-label="Number of bottles">
                <button id="less" aria-label="One fewer bottle"><svg class="icon" aria-hidden="true"><use href="assets/icons.svg#minus"/></svg></button>
                <output id="quantity" aria-label="Bottles">1</output>
                <button id="more" aria-label="One more bottle"><svg class="icon" aria-hidden="true"><use href="assets/icons.svg#plus"/></svg></button>
              </div>
              <button id="remove">Remove</button>
            </div>
          </div>
        </div>
        <div class="line subtotal"><span>Subtotal</span><output id="total" aria-live="polite"></output></div>
        <p id="savings" hidden></p>
        <div class="bag-next">
          <button id="review" class="cta">Preview checkout <svg class="icon" aria-hidden="true"><use href="assets/icons.svg#next"/></svg></button>
          <p class="note">Orders open at launch.</p>
        </div>
        <div id="review-details" hidden>
          <button id="edit-bag">Edit bag</button>
          <h3>Checkout opens at launch.</h3>
          <p>No order has been placed. Save your bag or ask us to email you when it’s time to order.</p>
          <a class="cta" href="mailto:contact@brawlerbrain.com?subject=Brawler%20Brain%20launch%20alert&amp;body=Please%20email%20me%20when%20Brawler%20Brain%20launches.">Request launch email <svg class="icon" aria-hidden="true"><use href="assets/icons.svg#next"/></svg></a>
          <small>Opens your email app</small>
        </div>
        <button id="save" class="save-link">Save bag</button>
        <input id="bag-link" aria-label="Saved bag link" readonly hidden>
        <p id="status" role="status"></p>
      </div>
    </div>
  </dialog>
  <dialog class="plan-change" aria-labelledby="change-title" aria-describedby="change-detail">
    <form method="dialog">
      <h2 id="change-title">Change delivery plan?</h2>
      <p id="change-detail"></p>
      <button class="cta" id="apply-plan" value="apply"></button>
      <button class="cancel-plan" value="cancel" autofocus>Cancel</button>
    </form>
  </dialog>
`);
