/*
  gift-box-store.js
  说明：礼盒包装数据模型与业务逻辑。
  - 支持生日、婚礼、节日三种包装类型
  - 包含包装纸、贺卡、丝带、留言位置
  - 支持多件商品尺寸检测
  - 礼盒费用计算
*/

import { readJSON, writeJSON } from "./store.js";

const GIFT_BOX_KEY = "aurora_giftbox_v1";

export const GIFT_BOX_TYPES = [
  {
    key: "birthday",
    name: "生日包装",
    price: 29,
    description: "温馨生日主题，适合送给亲友",
    wrapPaper: {
      color: "#ff6b9d",
      pattern: "🎂🎈🎁",
      name: "粉色波点生日纸"
    },
    card: {
      style: "birthday",
      defaultText: "生日快乐！愿你每一天都充满欢笑与幸福。",
      color: "#ffd93d"
    },
    ribbon: {
      color: "#ff4757",
      style: "蝴蝶结",
      name: "红色丝带"
    },
    boxSize: { length: 30, width: 25, height: 15 }
  },
  {
    key: "wedding",
    name: "婚礼包装",
    price: 39,
    description: "优雅婚礼主题，适合新人礼物",
    wrapPaper: {
      color: "#f8f9fa",
      pattern: "💒👰🤵",
      name: "象牙白优雅纸"
    },
    card: {
      style: "wedding",
      defaultText: "新婚快乐！愿你们的爱情甜蜜如初，幸福永远。",
      color: "#e8d5b7"
    },
    ribbon: {
      color: "#d4af37",
      style: "缎带结",
      name: "金色缎带"
    },
    boxSize: { length: 35, width: 30, height: 20 }
  },
  {
    key: "holiday",
    name: "节日包装",
    price: 35,
    description: "喜庆节日主题，适合春节、中秋等节日",
    wrapPaper: {
      color: "#c0392b",
      pattern: "🎊🎉🏮",
      name: "中国红喜庆纸"
    },
    card: {
      style: "holiday",
      defaultText: "节日快乐！愿你佳节愉快，阖家幸福。",
      color: "#f39c12"
    },
    ribbon: {
      color: "#27ae60",
      style: "中国结",
      name: "绿色丝带"
    },
    boxSize: { length: 32, width: 28, height: 18 }
  }
];

export const BOX_SIZE_OPTIONS = [
  { key: "small", name: "小号", length: 25, width: 20, height: 10, capacity: 2, extraPrice: 0 },
  { key: "medium", name: "中号", length: 32, width: 26, height: 16, capacity: 4, extraPrice: 10 },
  { key: "large", name: "大号", length: 40, width: 35, height: 22, capacity: 8, extraPrice: 25 }
];

export function getGiftBoxConfig() {
  const config = readJSON(GIFT_BOX_KEY, {
    enabled: false,
    type: "birthday",
    boxSize: "medium",
    message: "",
    itemIds: []
  });
  return normalizeGiftBoxConfig(config);
}

export function setGiftBoxConfig(config) {
  writeJSON(GIFT_BOX_KEY, normalizeGiftBoxConfig(config));
  return getGiftBoxConfig();
}

export function clearGiftBoxConfig() {
  writeJSON(GIFT_BOX_KEY, {
    enabled: false,
    type: "birthday",
    boxSize: "medium",
    message: "",
    itemIds: []
  });
  return getGiftBoxConfig();
}

function normalizeGiftBoxConfig(config) {
  if (!config || typeof config !== "object") {
    return {
      enabled: false,
      type: "birthday",
      boxSize: "medium",
      message: "",
      itemIds: []
    };
  }
  return {
    enabled: Boolean(config.enabled),
    type: GIFT_BOX_TYPES.some(t => t.key === config.type) ? config.type : "birthday",
    boxSize: BOX_SIZE_OPTIONS.some(s => s.key === config.boxSize) ? config.boxSize : "medium",
    message: String(config.message || ""),
    itemIds: Array.isArray(config.itemIds) ? config.itemIds.map(id => String(id)) : []
  };
}

export function getGiftBoxType(typeKey) {
  return GIFT_BOX_TYPES.find(t => t.key === typeKey) || GIFT_BOX_TYPES[0];
}

export function getBoxSizeOption(sizeKey) {
  return BOX_SIZE_OPTIONS.find(s => s.key === sizeKey) || BOX_SIZE_OPTIONS[1];
}

export function calculateGiftBoxPrice(config) {
  if (!config?.enabled) return 0;
  const type = getGiftBoxType(config.type);
  const size = getBoxSizeOption(config.boxSize);
  return type.price + size.extraPrice;
}

export function estimateProductSize(product) {
  if (!product) return { length: 0, width: 0, height: 0, volume: 0 };
  const category = product.category;
  const price = product.price || 100;
  let baseSize;
  
  switch (category) {
    case "数码":
      baseSize = { length: 18, width: 12, height: 5 };
      break;
    case "家居":
      baseSize = { length: 20, width: 18, height: 10 };
      break;
    case "美妆":
      baseSize = { length: 10, width: 8, height: 6 };
      break;
    case "运动":
      baseSize = { length: 22, width: 15, height: 8 };
      break;
    case "食品":
      baseSize = { length: 15, width: 10, height: 8 };
      break;
    case "服饰":
      baseSize = { length: 25, width: 20, height: 5 };
      break;
    case "母婴":
      baseSize = { length: 18, width: 14, height: 10 };
      break;
    case "办公":
      baseSize = { length: 20, width: 12, height: 6 };
      break;
    default:
      baseSize = { length: 15, width: 12, height: 8 };
  }
  
  const scale = Math.min(1.5, Math.max(0.6, price / 200));
  const size = {
    length: Math.round(baseSize.length * scale),
    width: Math.round(baseSize.width * scale),
    height: Math.round(baseSize.height * scale)
  };
  size.volume = size.length * size.width * size.height;
  
  return size;
}

export function checkBoxFit(cartLines, boxSizeKey) {
  const boxSize = getBoxSizeOption(boxSizeKey);
  const boxVolume = boxSize.length * boxSize.width * boxSize.height;
  
  let totalVolume = 0;
  let maxLength = 0;
  let maxWidth = 0;
  let maxHeight = 0;
  let itemCount = 0;
  const oversizedItems = [];
  
  cartLines.forEach(line => {
    if (!line.product) return;
    const size = estimateProductSize(line.product);
    const qty = line.qty || 1;
    
    for (let i = 0; i < qty; i++) {
      totalVolume += size.volume;
      itemCount++;
      
      if (size.length > maxLength) maxLength = size.length;
      if (size.width > maxWidth) maxWidth = size.width;
      if (size.height > maxHeight) maxHeight = size.height;
    }
    
    if (size.length > boxSize.length || size.width > boxSize.width || size.height > boxSize.height) {
      oversizedItems.push({
        product: line.product,
        itemSize: size,
        boxSize: { length: boxSize.length, width: boxSize.width, height: boxSize.height }
      });
    }
  });
  
  const usableVolume = boxVolume * 0.7;
  const volumeFit = totalVolume <= usableVolume;
  const dimensionFit = maxLength <= boxSize.length && maxWidth <= boxSize.width && maxHeight <= boxSize.height;
  const countFit = itemCount <= boxSize.capacity;
  const fits = volumeFit && dimensionFit && countFit && oversizedItems.length === 0;
  
  let recommendedSize = boxSizeKey;
  if (!fits) {
    if (boxSizeKey === "small") recommendedSize = "medium";
    else if (boxSizeKey === "medium") recommendedSize = "large";
  }
  
  return {
    fits,
    totalVolume,
    usableVolume,
    boxVolume,
    itemCount,
    capacity: boxSize.capacity,
    volumeUsed: Math.round((totalVolume / usableVolume) * 100),
    oversizedItems,
    dimensionFit,
    volumeFit,
    countFit,
    boxSize,
    recommendedSize,
    maxDimensions: { length: maxLength, width: maxWidth, height: maxHeight }
  };
}
