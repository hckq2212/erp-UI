const MAX_QUANTITY = 2147483647;

function isValidQuantity(quantity) {
  return Number.isInteger(quantity) && quantity >= 1 && quantity <= MAX_QUANTITY;
}

function parseQuantity(value) {
  return /^\d+$/.test(value) && isValidQuantity(Number(value)) ? Number(value) : null;
}

export function getQuotationPackageKey(item) {
  return String(item.packageKey || item.servicePackageId || item.packageName);
}

export function hasInvalidPackageQuantities(items) {
  return items.some((item) => item.normInput !== undefined || item.packageQuantityInput !== undefined);
}

export function updateQuotationPackageQuantity(items, packageKey, value) {
  const nextPackageQuantity = parseQuantity(value);
  const belongsToPackage = (item) => item.packageName !== 'STANDALONE' && getQuotationPackageKey(item) === packageKey;
  const nextQuantities = new Map();
  const packageItems = items.filter(belongsToPackage);
  let error;

  if (nextPackageQuantity === null) {
    error = 'Số gói phải là số nguyên dương hợp lệ.';
  } else {
    for (const item of packageItems) {
      const previousPackageQuantity = item.packageQuantity || 1;
      if (!isValidQuantity(item.quantity) || !isValidQuantity(previousPackageQuantity)) {
        error = 'Hãy kiểm tra số lượng dịch vụ đã lưu trong gói.';
        break;
      }
      // Scale the stored total exactly, including older rows with a fractional quantity per package.
      const scaled = BigInt(item.quantity) * BigInt(nextPackageQuantity);
      const divisor = BigInt(previousPackageQuantity);
      const quantity = Number(scaled / divisor);
      if (scaled % divisor !== 0n || !isValidQuantity(quantity)) {
        error = 'Hãy chỉnh số lượng mỗi gói để tổng số lượng dịch vụ là số nguyên hợp lệ.';
        break;
      }
      nextQuantities.set(item, quantity);
    }
  }

  return items.map((item) => {
    if (!belongsToPackage(item)) return item;
    if (error) return { ...item, packageQuantityInput: value, packageQuantityError: error };
    return {
      ...item,
      quantity: nextQuantities.get(item),
      packageQuantity: nextPackageQuantity,
      packageQuantityInput: undefined,
      packageQuantityError: undefined,
    };
  });
}

export function updateQuotationPackageServiceQuantity(items, index, value) {
  const item = items[index];
  const norm = parseQuantity(value);
  const quantity = norm * (item.packageQuantity || 1);
  const valid = norm !== null && isValidQuantity(quantity);
  const updated = items.map((row, rowIndex) => {
    if (rowIndex !== index) return row;
    return valid ? { ...row, norm, quantity, normInput: undefined } : { ...row, normInput: value };
  });

  if (valid && item.packageQuantityInput !== undefined) {
    return updateQuotationPackageQuantity(updated, getQuotationPackageKey(item), item.packageQuantityInput);
  }
  return updated;
}
