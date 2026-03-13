import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { insertProposalSchema, insertLineItemSchema } from "@shared/schema";

export async function registerRoutes(httpServer: Server, app: Express): Promise<void> {
  // Get all proposals
  app.get("/api/proposals", async (_req, res) => {
    const proposals = await storage.getProposals();
    res.json(proposals);
  });

  // Get single proposal with line items
  app.get("/api/proposals/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const proposal = await storage.getProposal(id);
    if (!proposal) return res.status(404).json({ message: "Proposal not found" });
    const items = await storage.getLineItems(id);
    res.json({ ...proposal, lineItems: items });
  });

  // Create proposal with line items
  app.post("/api/proposals", async (req, res) => {
    try {
      const { lineItems: items, ...proposalData } = req.body;
      const parsed = insertProposalSchema.parse(proposalData);
      const proposal = await storage.createProposal(parsed);

      if (items && Array.isArray(items)) {
        for (const item of items) {
          const parsedItem = insertLineItemSchema.parse({
            ...item,
            proposalId: proposal.id,
          });
          await storage.createLineItem(parsedItem);
        }
      }

      const createdItems = await storage.getLineItems(proposal.id);
      res.status(201).json({ ...proposal, lineItems: createdItems });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Update proposal with line items
  app.patch("/api/proposals/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const { lineItems: items, ...proposalData } = req.body;

      const updated = await storage.updateProposal(id, proposalData);
      if (!updated) return res.status(404).json({ message: "Proposal not found" });

      if (items && Array.isArray(items)) {
        await storage.deleteLineItemsByProposal(id);
        for (const item of items) {
          const parsedItem = insertLineItemSchema.parse({
            ...item,
            proposalId: id,
          });
          await storage.createLineItem(parsedItem);
        }
      }

      const updatedItems = await storage.getLineItems(id);
      res.json({ ...updated, lineItems: updatedItems });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  });

  // Delete proposal
  app.delete("/api/proposals/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const deleted = await storage.deleteProposal(id);
    if (!deleted) return res.status(404).json({ message: "Proposal not found" });
    res.json({ message: "Deleted" });
  });
}
