import { getSalesByProduct } from "../models/salesModel.js";

export const calculatePredictedDemand = async (productId) => {
  const sales = await getSalesByProduct(productId);
  const recentSales = sales.filter((sale) => {
    const saleDate = new Date(sale.date);
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    return saleDate >= thirtyDaysAgo;
  });

  if (!recentSales.length) {
    return 0;
  }

  const totalQuantity = recentSales.reduce((sum, sale) => sum + Number(sale.quantity), 0);
  return Math.ceil(totalQuantity / 30);
};
