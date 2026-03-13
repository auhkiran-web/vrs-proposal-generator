import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  Download,
  FileText,
  FileIcon,
  Pencil,
  Building2,
  MapPin,
  User,
  Calendar,
  Shield,
} from "lucide-react";
import type { Proposal, LineItem } from "@shared/schema";
import { generateDocx } from "../lib/generate-docx";
import { generatePdf } from "../lib/generate-pdf";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

const USD_TO_AED = 3.68;

export function ProposalView() {
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const params = useParams<{ id: string }>();
  const id = params?.id ? parseInt(params.id) : null;

  const { data, isLoading } = useQuery<Proposal & { lineItems: LineItem[] }>({
    queryKey: ["/api/proposals", id],
    queryFn: async () => {
      const res = await fetch(`/api/proposals/${id}`);
      if (!res.ok) throw new Error("Failed to fetch");
      return res.json();
    },
    enabled: id !== null,
  });

  if (isLoading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full" />
      </div>
    );
  }

  const items = data.lineItems || [];
  const subtotal = items.reduce((sum, item) => sum + item.totalCostAED, 0);
  const marginAmount = subtotal * (data.marginPercent / 100);
  const afterMargin = subtotal + marginAmount;
  const discountAmount = data.applyDiscount ? afterMargin * (data.discountPercent / 100) : 0;
  const afterDiscount = afterMargin - discountAmount;
  const vat = afterDiscount * 0.05;
  const total = afterDiscount + vat;

  const handleDownloadDocx = async () => {
    try {
      await generateDocx(data, items, { subtotal, marginAmount, afterMargin, discountAmount, afterDiscount, vat, total });
      toast({ title: "DOCX downloaded" });
    } catch (err: any) {
      toast({ title: "Error generating DOCX", description: err.message, variant: "destructive" });
    }
  };

  const handleDownloadPdf = async () => {
    try {
      await generatePdf(data, items, { subtotal, marginAmount, afterMargin, discountAmount, afterDiscount, vat, total });
      toast({ title: "PDF downloaded" });
    } catch (err: any) {
      toast({ title: "Error generating PDF", description: err.message, variant: "destructive" });
    }
  };

  const fmtAED = (n: number) =>
    n.toLocaleString("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

  return (
    <div className="space-y-6 pb-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/")} data-testid="btn-back">
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight" data-testid="view-title">
                {data.proposalNo}
              </h1>
              <Badge variant={data.status === "accepted" ? "default" : "secondary"}>
                {data.status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {data.clientCompany}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link href={`/edit/${data.id}`}>
            <Button variant="secondary" size="sm" data-testid="btn-edit">
              <Pencil className="h-3.5 w-3.5 mr-1.5" />
              Edit
            </Button>
          </Link>
          <Button variant="secondary" size="sm" onClick={handleDownloadDocx} data-testid="btn-download-docx">
            <FileText className="h-3.5 w-3.5 mr-1.5" />
            DOCX
          </Button>
          <Button size="sm" onClick={handleDownloadPdf} data-testid="btn-download-pdf">
            <FileIcon className="h-3.5 w-3.5 mr-1.5" />
            PDF
          </Button>
        </div>
      </div>

      {/* Proposal Preview */}
      <Card>
        <CardContent className="p-6 sm:p-8">
          {/* Header */}
          <div className="flex items-start justify-between mb-6">
            <div className="flex items-center gap-2">
              <Shield className="h-8 w-8 text-primary" />
              <div>
                <h2 className="font-bold text-lg">
                  <span className="text-green-500">Virus </span>
                  <span>Rescuers</span>
                </h2>
                <p className="text-xs text-muted-foreground">IT Solutions & Cybersecurity</p>
              </div>
            </div>
            <div className="text-right text-sm space-y-0.5">
              <p className="font-medium">{data.proposalNo}</p>
              <p className="text-muted-foreground">{data.proposalDate}</p>
              <p className="text-muted-foreground">Valid: {data.proposalValidity}</p>
            </div>
          </div>

          <Separator className="mb-6" />

          {/* Client Info */}
          <div className="mb-6 space-y-1">
            <div className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="font-semibold">{data.clientCompany}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span>{data.clientLocation}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <User className="h-4 w-4" />
              <span>{data.contactPerson}</span>
            </div>
          </div>

          <div className="mb-6">
            <p className="text-sm">Dear {data.clientName || data.contactPerson},</p>
            <p className="text-sm mt-2 font-medium">Subject: {data.subject}</p>
            <p className="text-sm mt-3 text-muted-foreground leading-relaxed">
              This is in response to your requirement for the Commercial Proposal for the above mentioned Solution. We are herewith submitting our proposal for the same.
            </p>
          </div>

          <Separator className="mb-6" />

          {/* BOQ Table */}
          <h3 className="font-semibold text-sm mb-3">
            Quote - Product Description & Professional Service
          </h3>

          <div className="overflow-x-auto mb-4">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-14 font-semibold">Sl.#</TableHead>
                  <TableHead className="font-semibold">Product Description</TableHead>
                  <TableHead className="w-20 font-semibold text-center">Units</TableHead>
                  <TableHead className="w-32 font-semibold text-right">Unit Price (AED)</TableHead>
                  <TableHead className="w-32 font-semibold text-right">Total Cost (AED)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((item, idx) => (
                  <TableRow key={idx} className={item.isAdditional ? "bg-muted/20" : ""}>
                    <TableCell className="text-center font-mono text-sm">
                      {item.isAdditional ? "+" : item.slNo}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm font-medium">{item.description}</div>
                      {item.details && (
                        <div className="text-xs text-muted-foreground mt-0.5 whitespace-pre-line">
                          {item.details}
                        </div>
                      )}
                    </TableCell>
                    <TableCell className="text-center font-mono text-sm">{item.quantity}</TableCell>
                    <TableCell className="text-right font-mono text-sm">
                      {fmtAED(item.unitPriceAED)}
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm font-medium">
                      {fmtAED(item.totalCostAED)}
                    </TableCell>
                  </TableRow>
                ))}

                {/* Discount row */}
                {data.applyDiscount && data.discountPercent > 0 && (
                  <TableRow className="bg-green-50 dark:bg-green-950/20">
                    <TableCell></TableCell>
                    <TableCell colSpan={3} className="text-sm font-medium text-green-700 dark:text-green-400">
                      Discount Applied ({data.discountPercent}%)
                    </TableCell>
                    <TableCell className="text-right font-mono text-sm text-green-700 dark:text-green-400">
                      - {fmtAED(discountAmount)}
                    </TableCell>
                  </TableRow>
                )}

                {/* Subtotal */}
                <TableRow className="border-t-2">
                  <TableCell></TableCell>
                  <TableCell colSpan={3} className="font-semibold text-sm">Sub TOTAL</TableCell>
                  <TableCell className="text-right font-mono text-sm font-semibold">
                    {fmtAED(afterDiscount)}
                  </TableCell>
                </TableRow>

                {/* VAT */}
                <TableRow>
                  <TableCell></TableCell>
                  <TableCell colSpan={3} className="text-sm">VAT 5%</TableCell>
                  <TableCell className="text-right font-mono text-sm">
                    {fmtAED(vat)}
                  </TableCell>
                </TableRow>

                {/* Total */}
                <TableRow className="bg-primary/5">
                  <TableCell></TableCell>
                  <TableCell colSpan={3} className="font-bold text-sm">TOTAL</TableCell>
                  <TableCell className="text-right font-mono font-bold text-primary">
                    {fmtAED(total)}
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>

          {data.marginPercent > 0 && (
            <p className="text-xs text-muted-foreground mb-4">
              Margin of {data.marginPercent}% (AED {fmtAED(marginAmount)}) included in pricing.
            </p>
          )}

          <Separator className="my-6" />

          {/* Payment Terms */}
          <h3 className="font-semibold text-sm mb-3 underline">
            PAYMENT TERMS CONDITIONS
          </h3>
          <div className="space-y-1 text-sm mb-6">
            <p><span className="font-medium">Payment Term:</span> {data.paymentTerm}</p>
            <p><span className="font-medium">Delivery SLA:</span> {data.deliverySLA}</p>
            <p><span className="font-medium">Proposal Validity:</span> {data.proposalValidity}</p>
          </div>

          <Separator className="my-6" />

          {/* Contact Info */}
          <div className="text-sm space-y-1 mb-6">
            <h3 className="font-semibold text-sm text-green-600 dark:text-green-400 mb-2">
              Our Contact Information
            </h3>
            <p className="font-bold">
              <span className="text-green-500">Virus </span>
              <span>Rescuers</span>
            </p>
            <p className="text-muted-foreground">Al Nasr Plaza Building, Office # 315</p>
            <p className="text-muted-foreground">P.O. Box 119645</p>
            <p className="text-muted-foreground">Dubai, United Arab Emirates. Tel: +971-4-3348486</p>
            <p className="text-muted-foreground">Email: info@virusrescuers.com</p>
            <p className="text-muted-foreground">Web: www.virusrescuers.com</p>
          </div>

          <Separator className="my-6" />

          {/* Signature */}
          <div className="text-sm space-y-0.5">
            <p>Thank you & Regards,</p>
            <p>For <span className="text-green-500 font-bold">Virus </span><span className="font-bold">Rescuers</span></p>
            <p>Mr. Kiran Prasad K</p>
            <p className="text-muted-foreground">050-8546988</p>
            <p className="text-muted-foreground">kiran@vrs.ae</p>
          </div>
        </CardContent>
      </Card>

      {/* Download bar */}
      <div className="flex items-center justify-center gap-3">
        <Button variant="secondary" onClick={handleDownloadDocx} data-testid="btn-download-docx-bottom">
          <Download className="h-4 w-4 mr-1.5" />
          Download DOCX
        </Button>
        <Button onClick={handleDownloadPdf} data-testid="btn-download-pdf-bottom">
          <Download className="h-4 w-4 mr-1.5" />
          Download PDF
        </Button>
      </div>
    </div>
  );
}
