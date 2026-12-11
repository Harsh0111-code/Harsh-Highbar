import React from 'react';
import { Award, Gift, Copy, CheckCircle2, ArrowRight } from 'lucide-react';
import { useRestaurant } from '../context/RestaurantContext';
import { LOYALTY_REWARDS } from '../data/seed';
import { getMembershipTier } from '../lib/crypto';
import { AppRoute } from '../components/Navbar';

interface LoyaltyPageProps {
  onNavigate: (route: AppRoute) => void;
}

export const LoyaltyPage: React.FC<LoyaltyPageProps> = ({ onNavigate }) => {
  const { db, currentUser, vouchers, redeemLoyaltyReward, notify } = useRestaurant();

  if (!db) return null;

  if (!currentUser) {
    return (
      <div className="bg-[#0B0B0D] min-h-[70vh] flex items-center justify-center px-4">
        <div className="max-w-md w-full p-8 rounded-2xl bg-[#141418] border border-white/10 text-center space-y-4">
          <Award className="w-10 h-10 text-[#D4AF37] mx-auto" />
          <h1 className="font-display text-3xl text-[#F5F2EB]">HARSH HIGHBAR Rewards</h1>
          <p className="text-sm text-[#9E998E]">
            Sign in to view your membership tier, redeemable vouchers, and referral bonuses.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="w-full py-3 bg-[#D4AF37] text-[#0B0B0D] font-semibold text-sm rounded-lg hover:bg-[#E5C76B]"
          >
            Sign In / Join Programme
          </button>
        </div>
      </div>
    );
  }

  const tier = getMembershipTier(currentUser.lifetimePoints);
  const myTx = db.loyaltyTransactions.filter((t) => t.userId === currentUser.id);
  const myVouchers = vouchers.filter((v) => v.userId === currentUser.id);
  const myCompletedOrders = db.orders.filter(
    (o) => o.userId === currentUser.id && o.status === 'Completed'
  );

  const nextTierThreshold =
    tier === 'Bronze' ? 400 : tier === 'Silver' ? 1000 : tier === 'Gold' ? 2500 : 2500;
  const progressPct = Math.min(100, Math.round((currentUser.lifetimePoints / nextTierThreshold) * 100));

  const copyReferral = () => {
    navigator.clipboard?.writeText(currentUser.referralCode);
    notify('success', `Referral code ${currentUser.referralCode} copied to clipboard.`);
  };

  return (
    <div className="bg-[#0B0B0D] min-h-screen py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        {/* Summary Banner */}
        <div className="p-8 rounded-2xl bg-[#141418] border border-[#D4AF37]/30 grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
          <div>
            <p className="text-xs tracking-[0.16em] uppercase text-[#D4AF37] font-medium">
              Membership Status · {tier}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#F5F2EB] mt-2">
              {currentUser.name}
            </h1>
            <p className="text-xs text-[#9E998E] mt-2">
              Earn 1 point for every ₹{db.restaurantSettings.loyaltyEarnDivisorInr} spent on completed orders.
            </p>
          </div>

          <div className="space-y-2">
            <p className="text-xs text-[#9E998E]">Available Points Balance</p>
            <p className="font-mono tabular-nums text-4xl font-semibold text-[#D4AF37]">
              {currentUser.loyaltyPoints.toLocaleString('en-IN')} pts
            </p>
            <div className="w-full h-2 bg-[#0B0B0D] rounded-full overflow-hidden border border-white/10">
              <div className="h-full bg-[#D4AF37]" style={{ width: `${progressPct}%` }} />
            </div>
            <p className="text-xs text-[#9E998E] font-mono tabular-nums">
              {currentUser.lifetimePoints} / {nextTierThreshold} lifetime pts toward next privilege tier
            </p>
          </div>

          <div className="p-5 rounded-xl bg-[#0B0B0D] border border-white/10 space-y-2">
            <p className="text-xs font-medium text-[#D4AF37]">Invite Friends · Referral Programme</p>
            <p className="text-xs text-[#9E998E]">
              Share your code. You receive 100 pts and your guest receives 75 welcome pts on sign-up.
            </p>
            <div className="flex items-center justify-between pt-2">
              <span className="font-mono text-sm font-semibold text-[#F5F2EB]">
                {currentUser.referralCode}
              </span>
              <button
                type="button"
                onClick={copyReferral}
                className="inline-flex items-center gap-1.5 text-xs text-[#D4AF37] hover:underline"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>
          </div>
        </div>

        {/* Reward Redemption Catalog */}
        <section className="space-y-5">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#F5F2EB]">
              Redeem Dining Vouchers
            </h2>
            <p className="text-sm text-[#9E998E] mt-1">
              Redemptions deduct points immediately and generate a personal checkout voucher.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {LOYALTY_REWARDS.map((reward) => {
              const canAfford = currentUser.loyaltyPoints >= reward.pointsCost;
              return (
                <div
                  key={reward.id}
                  className="p-6 rounded-2xl bg-[#141418] border border-white/10 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono tabular-nums text-[#D4AF37] font-semibold">
                        {reward.pointsCost} Points
                      </span>
                      <span className="text-[#9E998E] font-mono tabular-nums">
                        Min order ₹{reward.minOrderInr}
                      </span>
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#F5F2EB] mt-3">
                      {reward.title}
                    </h3>
                    <p className="text-sm text-[#9E998E] mt-2">{reward.description}</p>
                  </div>
                  <button
                    type="button"
                    disabled={!canAfford}
                    onClick={() => redeemLoyaltyReward(reward)}
                    className="mt-6 w-full py-2.5 px-4 rounded-lg text-xs font-semibold transition-colors bg-[#D4AF37] text-[#0B0B0D] hover:bg-[#E5C76B] disabled:bg-white/10 disabled:text-[#9E998E] disabled:cursor-not-allowed"
                  >
                    {canAfford ? 'Redeem Reward' : `Need ${reward.pointsCost - currentUser.loyaltyPoints} More Pts`}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Active Vouchers + Ledger */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="p-6 rounded-2xl bg-[#141418] border border-white/10 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
                Your Redeemed Vouchers
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('menu')}
                className="text-xs text-[#D4AF37] hover:underline inline-flex items-center gap-1"
              >
                <span>Order Now</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
            {myVouchers.length === 0 ? (
              <p className="text-sm text-[#9E998E] py-6">
                No redeemed vouchers yet. Redeem points above to generate a checkout voucher.
              </p>
            ) : (
              <div className="space-y-3">
                {myVouchers.map((v) => (
                  <div
                    key={v.id}
                    className="p-4 rounded-xl bg-[#0B0B0D] border border-white/10 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#F5F2EB]">{v.title}</p>
                      <p className="text-xs font-mono text-[#D4AF37] mt-0.5">{v.code}</p>
                    </div>
                    <span
                      className={`text-xs font-medium ${
                        v.used ? 'text-[#9E998E]' : 'text-emerald-400 inline-flex items-center gap-1'
                      }`}
                    >
                      {!v.used && <CheckCircle2 className="w-3.5 h-3.5" />}
                      {v.used ? 'Used' : 'Ready for Checkout'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="p-6 rounded-2xl bg-[#141418] border border-white/10 space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#F5F2EB]">
              Points Ledger &amp; Eligible Purchase History
            </h2>
            <p className="text-xs text-[#9E998E]">
              {myCompletedOrders.length} completed orders eligible for loyalty rewards.
            </p>
            {myTx.length === 0 ? (
              <p className="text-sm text-[#9E998E] py-6">No loyalty transactions recorded yet.</p>
            ) : (
              <div className="divide-y divide-white/10">
                {myTx.map((tx) => (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-4">
                    <div>
                      <p className="text-sm text-[#F5F2EB]">{tx.description}</p>
                      <p className="text-xs text-[#9E998E] font-mono tabular-nums mt-0.5">
                        {tx.type} · {new Date(tx.createdAt).toLocaleDateString('en-IN')}
                      </p>
                    </div>
                    <span
                      className={`font-mono tabular-nums text-sm font-semibold ${
                        tx.points >= 0 ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {tx.points >= 0 ? `+${tx.points}` : tx.points} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
