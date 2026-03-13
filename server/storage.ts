import {
  type Proposal,
  type InsertProposal,
  type LineItem,
  type InsertLineItem,
} from "@shared/schema";

export interface IStorage {
  // Proposals
  getProposals(): Promise<Proposal[]>;
  getProposal(id: number): Promise<Proposal | undefined>;
  createProposal(proposal: InsertProposal): Promise<Proposal>;
  updateProposal(id: number, proposal: Partial<InsertProposal>): Promise<Proposal | undefined>;
  deleteProposal(id: number): Promise<boolean>;

  // Line Items
  getLineItems(proposalId: number): Promise<LineItem[]>;
  createLineItem(item: InsertLineItem): Promise<LineItem>;
  updateLineItem(id: number, item: Partial<InsertLineItem>): Promise<LineItem | undefined>;
  deleteLineItem(id: number): Promise<boolean>;
  deleteLineItemsByProposal(proposalId: number): Promise<boolean>;
}

export class MemStorage implements IStorage {
  private proposals: Map<number, Proposal> = new Map();
  private lineItems: Map<number, LineItem> = new Map();
  private proposalId = 1;
  private lineItemId = 1;

  async getProposals(): Promise<Proposal[]> {
    return Array.from(this.proposals.values()).sort((a, b) => b.id - a.id);
  }

  async getProposal(id: number): Promise<Proposal | undefined> {
    return this.proposals.get(id);
  }

  async createProposal(data: InsertProposal): Promise<Proposal> {
    const id = this.proposalId++;
    const proposal: Proposal = { ...data, id, marginPercent: data.marginPercent ?? 0, applyDiscount: data.applyDiscount ?? false, discountPercent: data.discountPercent ?? 0, proposalValidity: data.proposalValidity ?? "30 Days", clientLocation: data.clientLocation ?? "Abu Dhabi - United Arab Emirates", paymentTerm: data.paymentTerm ?? "30 Days PDC along with LPO", deliverySLA: data.deliverySLA ?? "5 working days after receiving the Purchase Order", currency: data.currency ?? "AED", status: data.status ?? "draft", createdAt: data.createdAt ?? new Date().toISOString() };
    this.proposals.set(id, proposal);
    return proposal;
  }

  async updateProposal(id: number, data: Partial<InsertProposal>): Promise<Proposal | undefined> {
    const existing = this.proposals.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...data };
    this.proposals.set(id, updated);
    return updated;
  }

  async deleteProposal(id: number): Promise<boolean> {
    // Also delete associated line items
    for (const [key, item] of this.lineItems) {
      if (item.proposalId === id) this.lineItems.delete(key);
    }
    return this.proposals.delete(id);
  }

  async getLineItems(proposalId: number): Promise<LineItem[]> {
    return Array.from(this.lineItems.values())
      .filter((item) => item.proposalId === proposalId)
      .sort((a, b) => a.slNo - b.slNo);
  }

  async createLineItem(data: InsertLineItem): Promise<LineItem> {
    const id = this.lineItemId++;
    const item: LineItem = { ...data, id, details: data.details ?? null, quantity: data.quantity ?? 1, unitPriceUSD: data.unitPriceUSD ?? 0, unitPriceAED: data.unitPriceAED ?? 0, totalCostAED: data.totalCostAED ?? 0, isAdditional: data.isAdditional ?? false };
    this.lineItems.set(id, item);
    return item;
  }

  async updateLineItem(id: number, data: Partial<InsertLineItem>): Promise<LineItem | undefined> {
    const existing = this.lineItems.get(id);
    if (!existing) return undefined;
    const updated = { ...existing, ...data };
    this.lineItems.set(id, updated);
    return updated;
  }

  async deleteLineItem(id: number): Promise<boolean> {
    return this.lineItems.delete(id);
  }

  async deleteLineItemsByProposal(proposalId: number): Promise<boolean> {
    for (const [key, item] of this.lineItems) {
      if (item.proposalId === proposalId) this.lineItems.delete(key);
    }
    return true;
  }
}

export const storage = new MemStorage();
