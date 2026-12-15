import { Link } from 'react-router-dom';
import { Award, MapPin, MessageCircle, ShieldCheck, Smartphone, Wrench } from 'lucide-react';
import { PageHeadline } from '../../components/UiPrimitives';
import { usePublicStoreData } from '../../hooks/usePublicStoreData';
import { ShopLayout } from '../../layouts/ShopLayout';
import { buildWhatsAppUrl } from '../../utils/whatsapp';

export function AboutPage() {
  const { shopConfig, categories } = usePublicStoreData();

  return (
    <ShopLayout shopConfig={shopConfig} categories={categories}>
      <div className="space-y-8">
        <PageHeadline
          title={`About ${shopConfig.shopName}`}
          subtitle={shopConfig.locationText || 'Gudalur, The Nilgiris, Tamil Nadu, India'}
        />

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 rounded-2xl border border-[#E5E5E5] bg-[#F7F7F7] overflow-hidden">
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center space-y-4">
            <h2 className="text-2xl font-bold text-[#111111]">
              Your Trusted Retail & Mobile Service Destination in Gudalur
            </h2>
            <p className="text-sm leading-relaxed text-[#666666]">{shopConfig.aboutSummary}</p>
            <p className="text-sm leading-relaxed text-[#666666]">
              Whether you are upgrading to a 5G smartphone, furnishing a workspace, setting up a desktop computer, or repairing an essential device, our team provides transparent pricing, genuine warranty support, and direct assistance via WhatsApp and in-store service.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link
                to="/catalog"
                className="inline-flex items-center rounded-lg bg-[#111111] px-4 py-2.5 text-sm font-semibold text-white"
              >
                Browse Products
              </Link>
              <a
                href={buildWhatsAppUrl(
                  shopConfig.whatsappNumber,
                  `Hello ${shopConfig.shopName}, I would like to connect with your team.`
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg border border-[#E5E5E5] bg-white px-4 py-2.5 text-sm font-semibold text-[#111111]"
              >
                <MessageCircle className="h-4 w-4" />
                Chat on WhatsApp
              </a>
            </div>
          </div>
          <div className="lg:col-span-6 border-t lg:border-t-0 lg:border-l border-[#E5E5E5] bg-white">
            <img
              src="/images/hero-showcase.jpg"
              alt={shopConfig.shopName}
              className="h-full w-full object-cover min-h-[260px]"
            />
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Smartphone,
              title: 'Genuine Devices',
              desc: 'Authorized smartphones, accessories, electronics, and computer hardware.'
            },
            {
              icon: Wrench,
              title: 'In-House Repair Lab',
              desc: 'Transparent mobile servicing with photo intake and live Service ID tracking.'
            },
            {
              icon: ShieldCheck,
              title: 'Digital Invoices',
              desc: 'Permanent digital billing and warranty documentation shared directly via WhatsApp.'
            },
            {
              icon: Award,
              title: 'Local Support in Gudalur',
              desc: 'Convenient store collection and local delivery across Gudalur & The Nilgiris.'
            }
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.title} className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-2">
                <Icon className="h-5 w-5 text-[#111111]" />
                <h3 className="text-base font-bold text-[#111111]">{card.title}</h3>
                <p className="text-xs leading-relaxed text-[#666666]">{card.desc}</p>
              </div>
            );
          })}
        </section>

        <section className="rounded-xl border border-[#E5E5E5] bg-white p-5 flex items-center gap-3 text-sm text-[#666666]">
          <MapPin className="h-5 w-5 shrink-0 text-[#111111]" />
          <span>{shopConfig.address}</span>
        </section>
      </div>
    </ShopLayout>
  );
}
