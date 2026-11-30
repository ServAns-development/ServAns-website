import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata = {
  title: "Terms of service",
  description:
    "The rules for using ServAns: your account, your server data, acceptable use, availability and liability.",
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      updated="November 29, 2026"
      intro={
        <>
          These are the terms for using ServAns at servans.matumaka.com. By creating an account or using the
          service, you agree to them. If you do not agree, do not use ServAns. Plain language is used on
          purpose; it does not remove any rights you have under mandatory law.
        </>
      }
    >
      <h2>The service</h2>
      <p>
        ServAns is a dashboard that runs separately from your Minecraft server. A plugin installed on your
        server makes outbound HTTPS requests to the dashboard and sends performance, world, plugin and player
        data. You create server records on the site, copy a key into the plugin config, and the dashboard shows
        the data it receives.
      </p>
      <p>
        The free plan allows up to 3 servers per account and up to 2 invited accounts per server. Premium
        removes both limits for a one-time payment of $4.99. Checkout is not currently connected, so the
        site does not take payments and an administrator grants Premium manually. Plan limits, features and
        prices may change; the site will show the current offer.
      </p>

      <h2>Your account</h2>
      <ul>
        <li>Provide accurate account details and keep them up to date.</li>
        <li>
          Keep your password private and use a unique one. You are responsible for activity that happens
          through your account.
        </li>
        <li>Do not share your login or sell, transfer or lend your account to someone else.</li>
        <li>
          Administrators can change roles and plans, reset passwords and manage servers. An instance owner
          listed in the site configuration always has administrator access.
        </li>
      </ul>

      <h2>Your content and data</h2>
      <p>
        You keep ownership of the server names, settings, text and analytics data you submit to ServAns. You
        give the operator a limited licence to host, store, reproduce, process, display and transmit that
        content only as needed to run the service for you. Administrators can view and manage every server on
        the instance, including the data of accounts they do not own, as part of operating the site. The
        licence ends when the relevant content is deleted, apart from provider logs described in the privacy
        policy.
      </p>
      <p>
        You are responsible for what you submit. If your plugin sends player names or UUIDs, you are
        responsible for having a lawful basis to process that data and for informing your players about it.
        Do not upload content that you do not have the right to share, including material that infringes
        someone else&apos;s rights.
      </p>

      <h2>Acceptable use</h2>
      <p>You may not use ServAns to store, send or share:</p>
      <ul>
        <li>content that is illegal under German or EU law, or under the law that applies to you;</li>
        <li>
          content that is infringing, threatening, harassing, hateful, discriminatory or pornographic, or that
          exploits or endangers minors;
        </li>
        <li>malware, phishing material, spam or other content designed to harm people or systems.</li>
      </ul>
      <p>You may not abuse the service or its infrastructure. This includes:</p>
      <ul>
        <li>probing, scanning or attempting to break into the site, its database or other accounts;</li>
        <li>distributed denial-of-service attacks, automated scraping or bulk requests that disrupt the service;</li>
        <li>interfering with other users, their servers or their data;</li>
        <li>circumventing plan limits or access controls.</li>
      </ul>
      <p>
        The operator may remove content and suspend or delete accounts that break these terms, endanger the
        service or create legal risk. Where the law requires it, the operator may also respond to reports and
        requests from authorities.
      </p>

      <h2>Premium and payments</h2>
      <p>
        Premium is a one-time upgrade, not a subscription. There is no automatic renewal. Because checkout is
        not connected at the moment, no payment is taken through the site and Premium is granted manually by
        an administrator. If paid checkout is introduced later, the price, payment terms and any refund rules
        will be shown before you pay.
      </p>

      <h2>Availability and changes</h2>
      <p>
        ServAns is provided as-is. The operator aims for reliable service but cannot guarantee uninterrupted
        availability or that no data will ever be lost. Keep your own backups of anything important.
      </p>
      <p>
        Features, plan limits and the service itself may change or be discontinued. If the service is
        discontinued, reasonable notice will be given on the site. Analytics retention is controlled by each
        server&apos;s settings, so export or copy anything you want to keep before deleting a server or
        account.
      </p>

      <h2>Ending your use</h2>
      <p>
        You can stop using ServAns at any time and delete the servers you own from the dashboard. There is no
        self-service account deletion yet; contact the administrator to remove your account. Account removal
        does not automatically delete servers you still own, so delete them first if you want them gone.
      </p>
      <p>
        The operator may suspend or terminate access if these terms are broken, if required by law, or if
        your use threatens the service or other users. Where practical, you will be told why.
      </p>

      <h2>Disclaimer and liability</h2>
      <p>
        To the maximum extent permitted by law, ServAns is provided without warranties of any kind, and the
        operator is not liable for indirect, incidental or consequential damages, or for lost data, profits
        or business arising from use of the service.
      </p>
      <p>
        Nothing in these terms excludes or limits liability that cannot be excluded or limited by law,
        including liability for intent, gross negligence, injury to life, body or health, or mandatory
        consumer rights.
      </p>

      <h2>Governing law</h2>
      <p>
        These terms are governed by German law. If you are a consumer, this does not deprive you of the
        mandatory protections of the law in the country where you live.
      </p>

      <h2>Changes to these terms</h2>
      <p>
        If these terms change, the date at the top will be updated and material changes will be announced on
        the site. Continuing to use ServAns after a change means you accept the updated terms.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about these terms? Contact the site administrator, MatuMaKa, on Discord or Yapin. See also
        the <Link href="/privacy">privacy policy</Link>.
      </p>
    </LegalPage>
  );
}
