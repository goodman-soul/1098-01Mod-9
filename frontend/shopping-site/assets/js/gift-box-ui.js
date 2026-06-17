/*
  gift-box-ui.js
  说明：礼盒包装UI组件。
  - 礼盒类型选择（生日/婚礼/节日）
  - 礼盒尺寸选择
  - 包装预览（包装纸/贺卡/丝带/留言）
  - 尺寸适配检测
  - 费用计算与显示
*/

import {
  GIFT_BOX_TYPES,
  BOX_SIZE_OPTIONS,
  getGiftBoxConfig,
  setGiftBoxConfig,
  getGiftBoxType,
  getBoxSizeOption,
  calculateGiftBoxPrice,
  checkBoxFit
} from "./gift-box-store.js";

function money(n) {
  const v = Number(n) || 0;
  return `¥${v.toFixed(0)}`;
}

function escapeHTML(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function renderGiftBoxSection(cartLines, onConfigChange) {
  const config = getGiftBoxConfig();
  const fitResult = config.enabled ? checkBoxFit(cartLines, config.boxSize) : null;
  const giftBoxPrice = calculateGiftBoxPrice(config);
  
  const typeEmoji = {
    birthday: "🎂",
    wedding: "💒",
    holiday: "🎊"
  };
  
  const typeCards = GIFT_BOX_TYPES.map(type => `
    <div class="gift-type-card ${config.type === type.key ? "active" : ""}" data-type="${type.key}">
      <div class="emoji">${typeEmoji[type.key]}</div>
      <div class="name">${type.name}</div>
      <div class="price">${money(type.price)}</div>
    </div>
  `).join("");
  
  const sizeOptions = BOX_SIZE_OPTIONS.map(size => `
    <div class="size-option ${config.boxSize === size.key ? "active" : ""}" data-size="${size.key}">
      <div class="size-name">${size.name}</div>
      <div class="size-dimensions">${size.length}×${size.width}×${size.height}cm</div>
      <div class="size-capacity">最多${size.capacity}件商品</div>
      <div class="size-extra-price ${size.extraPrice === 0 ? "free" : ""}">
        ${size.extraPrice === 0 ? "免费" : `+${money(size.extraPrice)}`}
      </div>
    </div>
  `).join("");
  
  const giftType = getGiftBoxType(config.type);
  const boxSize = getBoxSizeOption(config.boxSize);
  
  let fitCheckHTML = "";
  if (fitResult) {
    let fitClass, fitIcon, fitTitle;
    if (fitResult.fits) {
      fitClass = "ok";
      fitIcon = "✅";
      fitTitle = "尺寸合适";
    } else if (fitResult.oversizedItems.length > 0) {
      fitClass = "error";
      fitIcon = "⚠️";
      fitTitle = "有商品尺寸过大";
    } else if (fitResult.volumeUsed > 90) {
      fitClass = "warning";
      fitIcon = "⚡";
      fitTitle = "空间较紧张";
    } else {
      fitClass = "error";
      fitIcon = "❌";
      fitTitle = "装不下";
    }
    
    let fitDetails = `已用空间 ${fitResult.volumeUsed}%，共 ${fitResult.itemCount}/${fitResult.capacity} 件商品`;
    if (fitResult.oversizedItems.length > 0) {
      const oversizedNames = fitResult.oversizedItems.map(item => item.product.name).join("、");
      fitDetails = `以下商品尺寸超过礼盒容量：${oversizedNames}`;
    } else if (!fitResult.countFit) {
      fitDetails = `商品数量（${fitResult.itemCount}件）超过礼盒容量（${fitResult.capacity}件）`;
    } else if (!fitResult.volumeFit) {
      fitDetails = `商品体积超过礼盒可用容量，建议选择更大尺寸`;
    }
    
    let actionHTML = "";
    if (!fitResult.fits && fitResult.recommendedSize !== config.boxSize) {
      const recSize = getBoxSizeOption(fitResult.recommendedSize);
      actionHTML = `
        <div class="fit-action">
          <button class="btn primary" type="button" data-action="upgrade-size" data-size="${fitResult.recommendedSize}">
            升级为${recSize.name}（+${money(recSize.extraPrice - boxSize.extraPrice)}）
          </button>
        </div>
      `;
    }
    
    fitCheckHTML = `
      <div class="fit-check ${fitClass}">
        <div class="fit-title">
          <span class="icon">${fitIcon}</span>
          <span>${fitTitle}</span>
        </div>
        <div class="fit-details">${fitDetails}</div>
        <div class="progress-bar">
          <div class="progress-fill" style="width: ${Math.min(100, fitResult.volumeUsed)}%"></div>
        </div>
        ${actionHTML}
      </div>
    `;
  }
  
  let previewHTML = "";
  if (config.enabled) {
    previewHTML = `
      <div class="gift-box-preview">
        <div class="gift-box-preview-title">包装预览</div>
        <div class="preview-box">
          <div class="box-body" style="background: ${giftType.wrapPaper.color};">
            <span style="opacity: 0.3;">${giftType.wrapPaper.pattern}</span>
          </div>
          <div class="box-lid" style="background: ${giftType.wrapPaper.color}; border-bottom: 2px solid rgba(0,0,0,0.1);">
            <span style="opacity: 0.3;">${giftType.wrapPaper.pattern}</span>
          </div>
          <div class="ribbon-h" style="background: ${giftType.ribbon.color};"></div>
          <div class="ribbon-v" style="background: ${giftType.ribbon.color};"></div>
          <div class="bow">🎀</div>
          <div class="card-preview" style="background: ${giftType.card.color};">
            💌
          </div>
        </div>
        <div class="preview-details">
          <div class="preview-detail-item">
            <div class="label">包装纸</div>
            <div class="value">
              <span class="color-swatch" style="background: ${giftType.wrapPaper.color};"></span>
              ${giftType.wrapPaper.name}
            </div>
          </div>
          <div class="preview-detail-item">
            <div class="label">贺卡</div>
            <div class="value">
              <span class="color-swatch" style="background: ${giftType.card.color};"></span>
              ${giftType.name}贺卡
            </div>
          </div>
          <div class="preview-detail-item">
            <div class="label">丝带</div>
            <div class="value">
              <span class="color-swatch" style="background: ${giftType.ribbon.color};"></span>
              ${giftType.ribbon.name}（${giftType.ribbon.style}）
            </div>
          </div>
          <div class="preview-detail-item">
            <div class="label">礼盒尺寸</div>
            <div class="value">${boxSize.name}（${boxSize.length}×${boxSize.width}×${boxSize.height}cm）</div>
          </div>
        </div>
        <div class="message-input">
          <label for="gift-message">贺卡留言（可选）</label>
          <textarea id="gift-message" data-role="gift-message" placeholder="写下你想说的话..." maxlength="200">${escapeHTML(config.message)}</textarea>
          <div class="char-count"><span data-role="message-count">${config.message.length}</span>/200</div>
        </div>
        ${fitCheckHTML}
      </div>
    `;
  }
  
  const optionsHTML = config.enabled ? `
    <div class="gift-box-options" data-role="gift-box-options">
      <div class="panel-title">选择包装类型</div>
      <div class="gift-box-types">
        ${typeCards}
      </div>
      
      <div class="panel-title" style="margin-top: 16px;">选择礼盒尺寸</div>
      <div class="gift-box-sizes">
        ${sizeOptions}
      </div>
      
      ${previewHTML}
    </div>
  ` : "";
  
  return `
    <div class="gift-box-section" data-role="gift-box-section">
      <div class="gift-box-toggle ${config.enabled ? "active" : ""}" data-action="toggle-gift-box">
        <input type="checkbox" ${config.enabled ? "checked" : ""} data-role="gift-box-checkbox" />
        <div class="icon">🎁</div>
        <div class="label">
          <div class="title">添加精美礼盒包装</div>
          <div class="desc">生日、婚礼、节日三种主题可选，支持自定义留言</div>
        </div>
        <div class="price-chip" style="${config.enabled ? "" : "opacity: 0.5;"}">${config.enabled ? money(giftBoxPrice) : "¥29起"}</div>
      </div>
      ${optionsHTML}
    </div>
  `;
}

export function bindGiftBoxEvents(container, cartLines, onConfigChange) {
  if (!container) return;
  
  container.addEventListener("click", (e) => {
    const toggle = e.target.closest("[data-action='toggle-gift-box']");
    const typeCard = e.target.closest(".gift-type-card");
    const sizeOption = e.target.closest(".size-option");
    const upgradeBtn = e.target.closest("[data-action='upgrade-size']");
    const checkbox = e.target.closest("[data-role='gift-box-checkbox']");
    
    if (checkbox) {
      e.stopPropagation();
    }
    
    if (toggle || checkbox) {
      const config = getGiftBoxConfig();
      const newEnabled = !config.enabled;
      const newConfig = setGiftBoxConfig({ ...config, enabled: newEnabled });
      if (onConfigChange) onConfigChange(newConfig);
      return;
    }
    
    if (typeCard) {
      const type = typeCard.getAttribute("data-type");
      const config = getGiftBoxConfig();
      const newConfig = setGiftBoxConfig({ ...config, type });
      if (onConfigChange) onConfigChange(newConfig);
      return;
    }
    
    if (sizeOption) {
      const size = sizeOption.getAttribute("data-size");
      const config = getGiftBoxConfig();
      const newConfig = setGiftBoxConfig({ ...config, boxSize: size });
      if (onConfigChange) onConfigChange(newConfig);
      return;
    }
    
    if (upgradeBtn) {
      const size = upgradeBtn.getAttribute("data-size");
      const config = getGiftBoxConfig();
      const newConfig = setGiftBoxConfig({ ...config, boxSize: size });
      if (onConfigChange) onConfigChange(newConfig);
      return;
    }
  });
  
  container.addEventListener("input", (e) => {
    const messageInput = e.target.closest("[data-role='gift-message']");
    if (messageInput) {
      const countEl = container.querySelector("[data-role='message-count']");
      if (countEl) {
        countEl.textContent = messageInput.value.length;
      }
      const config = getGiftBoxConfig();
      const newConfig = setGiftBoxConfig({ ...config, message: messageInput.value });
      if (onConfigChange) onConfigChange(newConfig);
    }
  });
}

export function getGiftBoxFeeDisplay(giftBoxFee, giftBoxInfo) {
  if (!giftBoxFee || !giftBoxInfo) return "";
  return `
    <div class="item">
      <div>
        礼盒包装
        <span class="muted" style="font-size: 12px; margin-left: 8px;">
          (${giftBoxInfo.typeName} · ${giftBoxInfo.sizeName})
        </span>
      </div>
      <div class="tag"><span class="chip">${money(giftBoxFee)}</span></div>
    </div>
  `;
}
