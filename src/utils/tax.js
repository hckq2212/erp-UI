/**
 * Fetch business information from Xinvoice by tax ID.
 * @param {string} taxId - The tax ID to fetch info for (10 or 13 digits)
 * @param {{signal?: AbortSignal}} options
 * @returns {Promise<{name: string, address: string, status?: string, internationalName?: string, shortName?: string} | null>}
 */
export const fetchTaxInfo = async (taxId, { signal } = {}) => {
  if (!taxId) return null;

  // Clean tax ID: remove spaces and dashes
  const cleanTaxId = taxId.replace(/[\s-]/g, '');

  // Basic validation: 10 or 13 digits
  if (!/^\d{10}(\d{3})?$/.test(cleanTaxId)) {
    return null;
  }

  try {
    const response = await fetch(`https://api.xinvoice.vn/gdt-api/tax-payer/${cleanTaxId}`, { signal });
    if (!response.ok) {
      return null;
    }

    const res = await response.json();
    const data = res?.code === '00' ? res.data : res;
    const name = typeof data?.name === 'string' ? data.name.trim() : '';
    if (!name) return null;

    return {
      name,
      address: typeof data.address === 'string' ? data.address.trim() : '',
      status: data.status,
      internationalName: data.internationalName || '',
      shortName: data.shortName || ''
    };
  } catch (error) {
    if (error.name !== 'AbortError') console.error('Error fetching tax info:', error);
    return null;
  }
};

