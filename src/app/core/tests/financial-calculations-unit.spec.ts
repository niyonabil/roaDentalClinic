import { describe, it, expect } from 'vitest';

/**
 * Moteur de Calcul Financier Dentaire
 */
export function calculateFinancialTotals(params: {
  items: { quantity: number; unitPrice: number }[];
  discountAmount?: number;
  discountPercentage?: number;
  taxRatePercentage?: number;
  appliedAdvanceAmount?: number;
  payments?: { amount: number }[];
}) {
  const subtotal = params.items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  
  let discount = params.discountAmount || 0;
  if (params.discountPercentage && params.discountPercentage > 0) {
    discount = (subtotal * params.discountPercentage) / 100;
  }

  const taxableSubtotal = Math.max(0, subtotal - discount);
  const taxAmount = params.taxRatePercentage ? (taxableSubtotal * params.taxRatePercentage) / 100 : 0;
  const netTotal = Math.round((taxableSubtotal + taxAmount) * 100) / 100;

  const advanceDeducted = params.appliedAdvanceAmount || 0;
  const totalDirectPaid = (params.payments || []).reduce((sum, p) => sum + p.amount, 0);

  const totalPaidAndDeducted = advanceDeducted + totalDirectPaid;
  const remainingBalance = Math.max(0, Math.round((netTotal - totalPaidAndDeducted) * 100) / 100);

  return {
    subtotal,
    discount,
    taxableSubtotal,
    taxAmount,
    netTotal,
    advanceDeducted,
    totalDirectPaid,
    totalPaidAndDeducted,
    remainingBalance
  };
}

describe('27. TESTS UNITAIRES DE CALCULS FINANCIERS', () => {
  it('devrait calculer un sous-total simple (100 DH + 200 DH = 300 DH)', () => {
    const res = calculateFinancialTotals({
      items: [
        { quantity: 1, unitPrice: 100 },
        { quantity: 1, unitPrice: 200 }
      ]
    });

    expect(res.subtotal).toBe(300);
    expect(res.discount).toBe(0);
    expect(res.netTotal).toBe(300);
    expect(res.remainingBalance).toBe(300);
  });

  it('devrait appliquer une remise forfaitaire (1000 DH - 100 DH remise = 900 DH)', () => {
    const res = calculateFinancialTotals({
      items: [{ quantity: 1, unitPrice: 1000 }],
      discountAmount: 100
    });

    expect(res.subtotal).toBe(1000);
    expect(res.discount).toBe(100);
    expect(res.netTotal).toBe(900);
    expect(res.remainingBalance).toBe(900);
  });

  it('devrait imputer une avance (2000 DH total - 500 DH avance = 1500 DH restant)', () => {
    const res = calculateFinancialTotals({
      items: [{ quantity: 1, unitPrice: 2000 }],
      appliedAdvanceAmount: 500
    });

    expect(res.subtotal).toBe(2000);
    expect(res.netTotal).toBe(2000);
    expect(res.advanceDeducted).toBe(500);
    expect(res.remainingBalance).toBe(1500);
  });

  it('devrait additionner des paiements échelonnés (500 DH + 300 DH + 200 DH = 1000 DH payés)', () => {
    const res = calculateFinancialTotals({
      items: [{ quantity: 1, unitPrice: 1000 }],
      payments: [
        { amount: 500 },
        { amount: 300 },
        { amount: 200 }
      ]
    });

    expect(res.netTotal).toBe(1000);
    expect(res.totalDirectPaid).toBe(1000);
    expect(res.remainingBalance).toBe(0);
  });

  it('devrait combiner remise, avance et paiements directs avec précision au centime', () => {
    const res = calculateFinancialTotals({
      items: [
        { quantity: 2, unitPrice: 1500 }, // 3000 DH
        { quantity: 1, unitPrice: 500 }   // 500 DH -> Subtotal = 3500 DH
      ],
      discountPercentage: 10,             // -350 DH -> Net = 3150 DH
      appliedAdvanceAmount: 1000,         // -1000 DH avance
      payments: [{ amount: 1500 }]        // -1500 DH paiement direct
    });

    expect(res.subtotal).toBe(3500);
    expect(res.discount).toBe(350);
    expect(res.netTotal).toBe(3150);
    expect(res.advanceDeducted).toBe(1000);
    expect(res.totalDirectPaid).toBe(1500);
    expect(res.totalPaidAndDeducted).toBe(2500);
    expect(res.remainingBalance).toBe(650);
  });
});
