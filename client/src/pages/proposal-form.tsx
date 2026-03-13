import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useLocation, useParams } from "wouter";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Plus,
  Trash2,
  Save,
  ArrowLeft,
  DollarSign,
  Percent,
  Tag,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Proposal, LineItem } from "@shared/schema";

const USD_TO_AED = 3.68;

interface LineItemForm {
  slNo: number;
  description: string;
  details: string;
  quantity: number;
  unitPriceUSD: number;
  unitPriceAED: number;
  totalCostAED: number;
  isAdditional: boolean;
}

function generateProposalNo() {
  const year = new Date().getFullYear().toString().slice(-2);
  const seq = String(Math.floor(Math.random() * 9000) + 1000);
  return `VRS/${year}/${seq}`;
}

function todayStr() {
  return new Date().toISOString().split("T")[0];
}

export function ProposalForm() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();
  const editId = params?.id ? parseInt(params.id) : null;
  const isEdit = editId !== null;

  // Form state
  const [proposalNo, setProposalNo] = useState(generateProposalNo());
  const [proposalDate, setProposalDate] = useState(todayStr());
  const [proposalValidity, setProposalValidity] = useState("30 Days");
  const [clientName, setClientName] = useState("");
  const [clientCompany, setClientCompany] = useState("");
  const [clientLocation, setClientLocation] = useState("Abu Dhabi - United Arab Emirates");
  const [contactPerson, setContactPerson] = useState("");
  const [subject, setSubject] = useState("");
  const [marginPercent, setMarginPercent] = useState(0);
  const [applyDiscount, setApplyDiscount] = useState(false);
  const [discountPercent, setDiscountPercent] = useState(0);
  const [paymentTerm, setPaymentTerm] = useState("30 Days PDC along with LPO");
  const [deliverySLA, setDeliverySLA] = useState("5 working days after receiving the Purchase Order");
  const [currency, setCurrency] = useState("AED");
  const [status, setStatus] = useState("draft");
  const [lineItems, setLineItems] = useState<LineItemForm[]>([
    {
      slNo: 1,
      description: "",
      details: "",
      quantity: 1,
      unitPriceUSD: 0,
      unitPriceAED: 0,
      totalCostAED: 0,
      isAdditional: false,
    },
  ]);

  // Fetch existing proposal for edit mode
  const { data: existingProposal, isLoading: isLoadingProposal } = useQuery<
    Proposal & { lineItems: LineItem[] }
  >({
    queryKey: ["/api/proposals", editId],
    queryFn: async () => {
      const res = await fetch(`/api/proposals/${editId}`);
      if (!res.ok) throw new Error("Failed to fetch proposal");
      return res.json();
    },
    enabled: isEdit,
  });

  // Populate form when editing
  useEffect(() => {
    if (existingProposal) {
      setProposalNo(existingProposal.proposalNo);
      setProposalDate(existingProposal.proposalDate);
      setProposalValidity(existingProposal.proposalValidity);
      setClientName(existingProposal.clientName);
      setClientCompany(existingProposal.clientCompany);
      setClientLocation(existingProposal.clientLocation);
      setContactPerson(existingProposal.contactPerson);
      setSubject(existingProposal.subject);
      setMarginPercent(existingProposal.marginPercent);
      setApplyDiscount(existingProposal.applyDiscount);
      setDiscountPercent(existingProposal.discountPercent);
      setPaymentTerm(existingProposal.paymentTerm);
      setDeliverySLA(existingProposal.deliverySLA);
      setCurrency(existingProposal.currency);
      setStatus(existingProposal.status);
      if (existingProposal.lineItems?.length > 0) {
        setLineItems(
          existingProposal.lineItems.map((li) => ({
            slNo: li.slNo,
            description: li.description,
            details: li.details || "",
            quantity: li.quantity,
            unitPriceUSD: li.unitPriceUSD,
            unitPriceAED: li.unitPriceAED,
            totalCostAED: li.totalCostAED,
            isAdditional: li.isAdditional,
          }))
        );
      }
    }
  }, [existingProposal]);

  // Recalculate AED prices when USD changes
  const updateLineItemPrice = (index: number, field: string, value: any) => {
    setLineItems((prev) => {
      const updated = [...prev];
      const item = { ...updated[index], [field]: value };

      if (field === "unitPriceUSD") {
        const usd = parseFloat(value) || 0;
        item.unitPriceAED = parseFloat((usd * USD_TO_AED).toFixed(2));
        item.totalCostAED = parseFloat((item.unitPriceAED * item.quantity).toFixed(2));
      } else if (field === "unitPriceAED") {
        const aed = parseFloat(value) || 0;
        item.unitPriceAED = aed;
        item.unitPriceUSD = parseFloat((aed / USD_TO_AED).toFixed(2));
        item.totalCostAED = parseFloat((aed * item.quantity).toFixed(2));
      } else if (field === "quantity") {
        const qty = parseInt(value) || 1;
        item.quantity = qty;
        item.totalCostAED = parseFloat((item.unitPriceAED * qty).toFixed(2));
      }

      updated[index] = item;
      return updated;
    });
  };

  const addLineItem = (isAdditional: boolean = false) => {
    setLineItems((prev) => [
      ...prev,
      {
        slNo: prev.length + 1,
        description: "",
        details: "",
        quantity: 1,
        unitPriceUSD: 0,
        unitPriceAED: 0,
        totalCostAED: 0,
        isAdditional,
      },
    ]);
  };

  const removeLineItem = (index: number) => {
    setLineItems((prev) => {
      const updated = prev.filter((_, i) => i !== index);
      return updated.map((item, i) => ({ ...item, slNo: i + 1 }));
    });
  };

  // Calculations
  const subtotal = lineItems.reduce((sum, item) => sum + item.totalCostAED, 0);
  const marginAmount = subtotal * (marginPercent / 100);
  const afterMargin = subtotal + marginAmount;
  const discountAmount = applyDiscount ? afterMargin * (discountPercent / 100) : 0;
  const afterDiscount = afterMargin - discountAmount;
  const vat = afterDiscount * 0.05;
  const total = afterDiscount + vat;

  // Save mutation
  const saveMutation = useMutation({
    mutationFn: async (data: any) => {
      if (isEdit) {
        await apiRequest("PATCH", `/api/proposals/${editId}`, data);
      } else {
        await apiRequest("POST", "/api/proposals", data);
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/proposals"] });
      toast({
        title: isEdit ? "Proposal updated" : "Proposal created",
      });
      navigate("/");
    },
    onError: (err: any) => {
      toast({
        title: "Error",
        description: err.message,
        variant: "destructive",
      });
    },
  });

  const handleSubmit = () => {
    if (!clientCompany.trim() || !contactPerson.trim() || !subject.trim()) {
      toast({
        title: "Missing fields",
        description: "Please fill in client company, contact person, and subject.",
        variant: "destructive",
      });
      return;
    }

    saveMutation.mutate({
      proposalNo,
      proposalDate,
      proposalValidity,
      clientName: clientName || contactPerson,
      clientCompany,
      clientLocation,
      contactPerson,
      subject,
      marginPercent: Number(marginPercent) || 0,
      applyDiscount: Boolean(applyDiscount),
      discountPercent: Number(discountPercent) || 0,
      paymentTerm,
      deliverySLA,
      currency,
      status,
      createdAt: isEdit ? existingProposal?.createdAt : new Date().toISOString(),
      lineItems: lineItems.map((li) => ({
        slNo: Number(li.slNo),
        description: li.description,
        details: li.details || null,
        quantity: Number(li.quantity) || 1,
        unitPriceUSD: Number(li.unitPriceUSD) || 0,
        unitPriceAED: Number(li.unitPriceAED) || 0,
        totalCostAED: Number(li.totalCostAED) || 0,
        isAdditional: Boolean(li.isAdditional),
      })),
    });
  };

  if (isEdit && isLoadingProposal) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/")} data-testid="btn-back">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-xl font-semibold tracking-tight" data-testid="form-title">
            {isEdit ? "Edit Proposal" : "New Proposal"}
          </h1>
          <p className="text-sm text-muted-foreground">{proposalNo}</p>
        </div>
      </div>

      {/* Proposal Details */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Proposal Details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="proposalNo">Proposal No.</Label>
            <Input
              id="proposalNo"
              value={proposalNo}
              onChange={(e) => setProposalNo(e.target.value)}
              data-testid="input-proposal-no"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="proposalDate">Date</Label>
            <Input
              id="proposalDate"
              type="date"
              value={proposalDate}
              onChange={(e) => setProposalDate(e.target.value)}
              data-testid="input-date"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="validity">Validity</Label>
            <Input
              id="validity"
              value={proposalValidity}
              onChange={(e) => setProposalValidity(e.target.value)}
              data-testid="input-validity"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="status">Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger data-testid="select-status">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="sent">Sent</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Client Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Client Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="clientCompany">Client Company *</Label>
            <Input
              id="clientCompany"
              placeholder="e.g. Alpha Dhabi Holdings"
              value={clientCompany}
              onChange={(e) => setClientCompany(e.target.value)}
              data-testid="input-client-company"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="contactPerson">Contact Person *</Label>
            <Input
              id="contactPerson"
              placeholder="e.g. Mr. Ahmed"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              data-testid="input-contact-person"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clientName">Client Name (salutation)</Label>
            <Input
              id="clientName"
              placeholder="e.g. Mr. Ahmed Al Mansouri"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              data-testid="input-client-name"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="clientLocation">Location</Label>
            <Input
              id="clientLocation"
              value={clientLocation}
              onChange={(e) => setClientLocation(e.target.value)}
              data-testid="input-location"
            />
          </div>
          <div className="space-y-1.5 md:col-span-2">
            <Label htmlFor="subject">Subject *</Label>
            <Input
              id="subject"
              placeholder="e.g. Proposal for Endpoint Protection with professional service"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              data-testid="input-subject"
            />
          </div>
        </CardContent>
      </Card>

      {/* BOQ Line Items */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">
            Quote - Product Description & Professional Service
          </CardTitle>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => addLineItem(true)}
              data-testid="btn-add-additional"
            >
              <Tag className="h-3.5 w-3.5 mr-1" />
              Add Additional Item
            </Button>
            <Button
              size="sm"
              onClick={() => addLineItem(false)}
              data-testid="btn-add-item"
            >
              <Plus className="h-3.5 w-3.5 mr-1" />
              Add Item
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-14">Sl.#</TableHead>
                  <TableHead className="min-w-[200px]">Description</TableHead>
                  <TableHead className="w-20">Qty</TableHead>
                  <TableHead className="w-32">
                    <div className="flex items-center gap-1">
                      <DollarSign className="h-3.5 w-3.5" />
                      Unit (USD)
                    </div>
                  </TableHead>
                  <TableHead className="w-32">Unit (AED)</TableHead>
                  <TableHead className="w-32">Total (AED)</TableHead>
                  <TableHead className="w-12"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {lineItems.map((item, idx) => (
                  <TableRow
                    key={idx}
                    className={item.isAdditional ? "bg-muted/30" : ""}
                    data-testid={`line-item-row-${idx}`}
                  >
                    <TableCell className="font-mono text-sm text-center">
                      {item.isAdditional ? (
                        <span className="text-xs text-muted-foreground">Add</span>
                      ) : (
                        item.slNo
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Input
                          placeholder="Product / Service name"
                          value={item.description}
                          onChange={(e) =>
                            updateLineItemPrice(idx, "description", e.target.value)
                          }
                          className="text-sm"
                          data-testid={`input-desc-${idx}`}
                        />
                        <Textarea
                          placeholder="Details (optional)"
                          value={item.details}
                          onChange={(e) =>
                            updateLineItemPrice(idx, "details", e.target.value)
                          }
                          className="text-xs min-h-[40px] resize-none"
                          rows={1}
                          data-testid={`input-details-${idx}`}
                        />
                      </div>
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        min={1}
                        value={item.quantity}
                        onChange={(e) =>
                          updateLineItemPrice(idx, "quantity", e.target.value)
                        }
                        className="text-sm text-center"
                        data-testid={`input-qty-${idx}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={item.unitPriceUSD || ""}
                        onChange={(e) =>
                          updateLineItemPrice(idx, "unitPriceUSD", e.target.value)
                        }
                        className="text-sm"
                        placeholder="0.00"
                        data-testid={`input-usd-${idx}`}
                      />
                    </TableCell>
                    <TableCell>
                      <Input
                        type="number"
                        step="0.01"
                        min={0}
                        value={item.unitPriceAED || ""}
                        onChange={(e) =>
                          updateLineItemPrice(idx, "unitPriceAED", e.target.value)
                        }
                        className="text-sm"
                        placeholder="0.00"
                        data-testid={`input-aed-${idx}`}
                      />
                    </TableCell>
                    <TableCell className="font-mono text-sm font-medium">
                      {item.totalCostAED.toLocaleString("en-AE", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </TableCell>
                    <TableCell>
                      {lineItems.length > 1 && (
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => removeLineItem(idx)}
                          data-testid={`btn-remove-item-${idx}`}
                        >
                          <Trash2 className="h-3.5 w-3.5 text-destructive" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <p className="text-xs text-muted-foreground mt-2">
            Conversion rate: $1 USD = {USD_TO_AED} AED. Enter price in USD or AED — the other auto-converts.
          </p>
        </CardContent>
      </Card>

      {/* Margin & Discount */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Percent className="h-4 w-4" />
            Margin & Discount
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="space-y-1.5">
            <Label htmlFor="margin">Margin %</Label>
            <Input
              id="margin"
              type="number"
              step="0.1"
              min={0}
              max={100}
              value={marginPercent}
              onChange={(e) => setMarginPercent(parseFloat(e.target.value) || 0)}
              data-testid="input-margin"
            />
            <p className="text-xs text-muted-foreground">
              Added on top of base cost
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <Switch
                id="discount"
                checked={applyDiscount}
                onCheckedChange={setApplyDiscount}
                data-testid="switch-discount"
              />
              <Label htmlFor="discount">Apply Discount</Label>
            </div>
            {applyDiscount && (
              <div className="space-y-1.5">
                <Label htmlFor="discountPct">Discount %</Label>
                <Input
                  id="discountPct"
                  type="number"
                  step="0.1"
                  min={0}
                  max={100}
                  value={discountPercent}
                  onChange={(e) =>
                    setDiscountPercent(parseFloat(e.target.value) || 0)
                  }
                  data-testid="input-discount"
                />
              </div>
            )}
          </div>

          {/* Summary */}
          <div className="bg-muted/50 rounded-lg p-4 space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="font-mono">
                AED {subtotal.toLocaleString("en-AE", { minimumFractionDigits: 2 })}
              </span>
            </div>
            {marginPercent > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Margin ({marginPercent}%)</span>
                <span className="font-mono text-primary">
                  + AED {marginAmount.toLocaleString("en-AE", { minimumFractionDigits: 2 })}
                </span>
              </div>
            )}
            {applyDiscount && discountPercent > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Discount ({discountPercent}%)</span>
                <span className="font-mono text-destructive">
                  - AED {discountAmount.toLocaleString("en-AE", { minimumFractionDigits: 2 })}
                </span>
              </div>
            )}
            <Separator />
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">VAT 5%</span>
              <span className="font-mono">
                AED {vat.toLocaleString("en-AE", { minimumFractionDigits: 2 })}
              </span>
            </div>
            <div className="flex justify-between font-semibold">
              <span>Total</span>
              <span className="font-mono text-primary">
                AED {total.toLocaleString("en-AE", { minimumFractionDigits: 2 })}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Payment Terms */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Payment Terms & Conditions</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="paymentTerm">Payment Term</Label>
            <Input
              id="paymentTerm"
              value={paymentTerm}
              onChange={(e) => setPaymentTerm(e.target.value)}
              data-testid="input-payment-term"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="deliverySLA">Delivery SLA</Label>
            <Input
              id="deliverySLA"
              value={deliverySLA}
              onChange={(e) => setDeliverySLA(e.target.value)}
              data-testid="input-delivery-sla"
            />
          </div>
        </CardContent>
      </Card>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3">
        <Button variant="secondary" onClick={() => navigate("/")} data-testid="btn-cancel">
          Cancel
        </Button>
        <Button
          onClick={handleSubmit}
          disabled={saveMutation.isPending}
          data-testid="btn-save-proposal"
        >
          <Save className="h-4 w-4 mr-1.5" />
          {saveMutation.isPending ? "Saving..." : isEdit ? "Update Proposal" : "Save Proposal"}
        </Button>
      </div>
    </div>
  );
}
