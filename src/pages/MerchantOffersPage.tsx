import * as React from 'react'
import { CheckCircle2, Copy, Info, Sparkles, Tag } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useWallet } from '@/context/WalletContext'
import { useToast } from '@/context/ToastContext'
import { getRecommendedOffers } from '@/lib/insightsEngine'
import { formatDate, formatINR } from '@/lib/utils'

export function MerchantOffersPage() {
  const { state, redeemOffer } = useWallet()
  const { toast } = useToast()
  const [filterCat, setFilterCat] = React.useState<string>('ALL')

  const recommended = React.useMemo(
    () => getRecommendedOffers(state.offers, state.transactions),
    [state.offers, state.transactions],
  )

  const categories = React.useMemo(
    () => ['ALL', ...Array.from(new Set(state.offers.map((o) => o.category)))],
    [state.offers],
  )

  const visible = recommended.filter(
    (item) => filterCat === 'ALL' || item.offer.category === filterCat,
  )

  const topCategories = Array.from(
    new Set(recommended.filter((r) => r.isTopMatch).map((r) => r.offer.category)),
  )

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code)
      toast({ title: `Demo code ${code} copied`, type: 'info' })
    } catch {
      toast({ title: `Demo code: ${code}`, type: 'info' })
    }
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-[#0B1F3A]">
          Smart Merchant Offers
        </h1>
        <p className="mt-0.5 text-sm text-slate-500">
          Personalized sample offers matched to your recent spending categories.
        </p>
      </div>

      {/* Demo Banner + AI Personalization Note */}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="flex items-start gap-3 rounded-2xl border border-sky-200 bg-[#EBF4FC] p-4 text-xs leading-relaxed text-[#004A99]">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0070E0]" />
          <div>
            <span className="font-bold">AI Spending Match:</span>{' '}
            {topCategories.length > 0
              ? `You frequently spend on ${topCategories.slice(0, 3).join(', ')}. Here are relevant demo offers prioritized for you.`
              : 'Add spending transactions to personalize offer recommendations automatically.'}
          </div>
        </div>
        <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-4 text-xs leading-relaxed text-amber-800">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
          <div>
            <span className="font-bold">Simulated Demo Offers Only:</span> These partner offers
            are sample hackathon placeholders and cannot be redeemed at real merchants.
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`shrink-0 rounded-xl px-3.5 py-1.5 text-xs font-bold transition-all ${
              filterCat === cat
                ? 'bg-[#002970] text-white'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            {cat === 'ALL' ? 'All Offers' : cat}
          </button>
        ))}
      </div>

      {/* Offer Grid */}
      <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {visible.map(({ offer, reason, isTopMatch }) => (
          <Card key={offer.id} className="flex flex-col justify-between card-shadow-hover">
            <CardHeader>
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EBF4FC] text-[#0070E0]">
                    <Tag className="h-5 w-5" />
                  </div>
                  <div>
                    <CardTitle>{offer.merchant}</CardTitle>
                    <CardDescription>{offer.category}</CardDescription>
                  </div>
                </div>
                <Badge variant="warning" className="text-[10px]">
                  DEMO
                </Badge>
              </div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Badge variant="navy">{offer.discountLabel}</Badge>
                {isTopMatch && (
                  <Badge variant="success">
                    <Sparkles className="h-3 w-3" />
                    AI Pick
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-4">
              <div className="space-y-2">
                <p className="text-sm font-bold text-[#0B1F3A]">{offer.title}</p>
                <p className="text-xs leading-relaxed text-slate-600">{offer.description}</p>
                <p className="rounded-xl bg-[#F4F8FC] px-3 py-2 text-[11px] text-[#0058B3]">
                  {reason}
                </p>
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span>Min spend: {formatINR(offer.minSpend)}</span>
                  <span>Valid till {formatDate(offer.validUntil)}</span>
                </div>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => void handleCopyCode(offer.code)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] font-bold text-[#002970] hover:border-[#0070E0]"
                >
                  {offer.code}
                  <Copy className="h-3 w-3 text-slate-400" />
                </button>
                <Button
                  size="sm"
                  variant={offer.redeemed ? 'success' : 'default'}
                  disabled={offer.redeemed}
                  onClick={() => {
                    redeemOffer(offer.id)
                    toast({
                      title: 'Demo offer saved!',
                      description: `${offer.merchant} code ${offer.code} marked redeemed (simulation only).`,
                      type: 'success',
                    })
                  }}
                >
                  {offer.redeemed ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Redeemed (Demo)
                    </>
                  ) : (
                    'Redeem Demo'
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </section>
    </div>
  )
}
