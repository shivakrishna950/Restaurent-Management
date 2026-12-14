import { Footer, repoUrl } from "../components/Footer";
import { Logo } from "../components/Logo";

const documents = {
  privacy: {
    title: "Privacy",
    sections: [
      [
        "What is stored",
        "Account names, email addresses and hashed passwords. Restaurant details, menus, staff, orders and invoices. A customer name and email when a bill is finalized.",
      ],
      ["What it is used for", "Running the app and emailing invoices to the address the waiter enters."],
      [
        "In your browser",
        "A sign in token is kept for the current tab and removed when you close it. The app sets no tracking cookies.",
      ],
      ["Deleting data", "Ask through the project page on GitHub. Do not post personal details there."],
    ],
  },
  terms: {
    title: "Terms",
    sections: [
      [
        "A project in development",
        "The app is provided as it is, with no promise of uptime or data retention.",
      ],
      ["Your data", "Do not rely on it as your only record of sales or tax. Keep your own copies."],
      ["Fair use", "Use your own account and do not try to reach data that belongs to someone else."],
    ],
  },
};

export function Legal({ type }: { type: keyof typeof documents }) {
  const { title, sections } = documents[type];
  return (
    <>
      <main className="mx-auto max-w-[680px] px-4 py-8">
        <Logo />
        <h1 className="heading-3 mt-12">{title}</h1>
        {sections.map(([heading, text]) => (
          <section key={heading} className="mt-8">
            <h2 className="heading-6">{heading}</h2>
            <p className="body-3 mt-2 text-stone-600">{text}</p>
          </section>
        ))}
        <a href={repoUrl} className="link mt-8 inline-block">
          Project page on GitHub
        </a>
      </main>
      <Footer />
    </>
  );
}
