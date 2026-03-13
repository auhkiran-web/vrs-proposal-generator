import { pgTable, text, serial, integer, real, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const proposals = pgTable("proposals", {
  id: serial("id").primaryKey(),
  proposalNo: text("proposal_no").notNull(),
  proposalDate: text("proposal_date").notNull(),
  proposalValidity: text("proposal_validity").notNull().default("30 Days"),
  clientName: text("client_name").notNull(),
  clientCompany: text("client_company").notNull(),
  clientLocation: text("client_location").notNull().default("Abu Dhabi - United Arab Emirates"),
  contactPerson: text("contact_person").notNull(),
  subject: text("subject").notNull(),
  marginPercent: real("margin_percent").notNull().default(0),
  applyDiscount: boolean("apply_discount").notNull().default(false),
  discountPercent: real("discount_percent").notNull().default(0),
  paymentTerm: text("payment_term").notNull().default("30 Days PDC along with LPO"),
  deliverySLA: text("delivery_sla").notNull().default("5 working days after receiving the Purchase Order"),
  currency: text("currency").notNull().default("AED"),
  status: text("status").notNull().default("draft"),
  createdAt: text("created_at"),
});

export const lineItems = pgTable("line_items", {
  id: serial("id").primaryKey(),
  proposalId: integer("proposal_id").notNull(),
  slNo: integer("sl_no").notNull(),
  description: text("description").notNull(),
  details: text("details"),
  quantity: integer("quantity").notNull().default(1),
  unitPriceUSD: real("unit_price_usd").notNull().default(0),
  unitPriceAED: real("unit_price_aed").notNull().default(0),
  totalCostAED: real("total_cost_aed").notNull().default(0),
  isAdditional: boolean("is_additional").notNull().default(false),
});

export const insertProposalSchema = createInsertSchema(proposals).omit({ id: true });
export const insertLineItemSchema = createInsertSchema(lineItems).omit({ id: true });

export type InsertProposal = z.infer<typeof insertProposalSchema>;
export type Proposal = typeof proposals.$inferSelect;
export type InsertLineItem = z.infer<typeof insertLineItemSchema>;
export type LineItem = typeof lineItems.$inferSelect;
