import { getTranslations } from "next-intl/server";
import { FaqAccordion } from "./faq-accordion";
import { FaqAskBox } from "./faq-ask-box";
import { FAQ_KEYS } from "./faq-keys";
import { TEXT } from "./landing-layout";

export async function SectionFaq() {
  const t = await getTranslations("Landing");
  const items = FAQ_KEYS.map((key) => ({ key, question: t(`faq_${key}_q`), answer: t(`faq_${key}_a`) }));
  return (
    <section id="faq" aria-labelledby="faq-title" className={`${TEXT} scroll-mt-20 py-20 lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,720px)] lg:gap-10 lg:pt-[150px] lg:pb-20`}>
      <h2 id="faq-title" className="mb-9 max-w-[5.3em] text-[2.5rem] leading-[1.06] font-medium tracking-[-0.05em] lg:text-[52px]">{t("faqTitle")}</h2>
      <FaqAccordion items={items} footer={<FaqAskBox section="landing" />} />
    </section>
  );
}
