import { ButtonLink, ListCard, PageShell, Section, Split, TextCard } from "@/components/site/page-kit";
import { AddressText, EmailLink, PhoneLink } from "@/site/components/site-contacts";
import { pageMetadata } from "@/site/lib/page-metadata";

export const metadata = pageMetadata({
  path: "/contacts",
  title: "Контакты",
  description: "Контакты Seven Hills в Астане: телефоны, почта, адрес головного офиса, региональная поддержка и европейское представительство в Праге.",
});

export default function Contacts() {
  return (
    <PageShell eyebrow="Контакты" title={<>Начнём с контекста. <em>Затем соберём решение.</em></>} lead="Расскажите, какую систему нужно создать, обновить или поддержать — подключим профильную команду Seven Hills.">
      <Section>
        <Split>
          <ListCard
            eyebrow="Головной офис · Астана"
            items={[
              <PhoneLink key="phone" label="Основной" />,
              <a key="reception" href="tel:+77172287862">Приёмная: +7 (7172) 287-862</a>,
              <a key="accounting" href="tel:+77172287863">Бухгалтерия: +7 (7172) 287-863</a>,
              <EmailLink key="email" />,
              <AddressText key="address" />,
            ]}
          />
          <TextCard eyebrow="Рабочий запрос" title={<>Опишите задачу. <em>Обсудим решение.</em></>} action={<ButtonLink href="/request">Направить запрос</ButtonLink>}>
            <p>Для нового проекта отправьте заявку. По действующим договорам обращайтесь в техническую поддержку.</p>
          </TextCard>
        </Split>
      </Section>
      <Section>
        <Split>
          <ListCard eyebrow="Региональная поддержка" items={["17 региональных сервисных центров", "Поддержка в 250+ населённых пунктах", <EmailLink key="support" support />]} />
          <TextCard
            eyebrow="Европейское представительство"
            title={<>Seven Hills Prague <em>s.r.o.</em></>}
            action={
              <a href="tel:+420777840512" className="text-brand text-[clamp(1.6rem,2.6vw,2.2rem)] leading-none font-bold tracking-[-0.03em]">
                +420 777 840 512
              </a>
            }
          >
            <p>
              Korunní 2569/108a, Vinohrady, Praha 10
              <br />
              ID: 05029511
            </p>
          </TextCard>
        </Split>
      </Section>
    </PageShell>
  );
}
