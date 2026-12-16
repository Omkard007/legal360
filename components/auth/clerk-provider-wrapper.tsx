"use client";

import { ClerkProvider } from "@clerk/nextjs";

export function ClerkProviderWrapper({
  publishableKey,
  children,
}: {
  publishableKey?: string;
  children: React.ReactNode;
}) {
  if (!publishableKey) {
    return <>{children}</>;
  }

  return (
    <ClerkProvider
      publishableKey={publishableKey}
      signInUrl="/sign-in"
      signUpUrl="/sign-up"
      afterSignOutUrl="/"
      appearance={{
        variables: {
          colorPrimary: "#FF5C55",
          colorForeground: "#393939",
          colorMutedForeground: "#57554F",
          colorBackground: "#FFFFFF",
          colorInput: "#FFFFFF",
          colorInputForeground: "#393939",
          borderRadius: "10px",
          fontFamily: "var(--font-geist-sans), ui-sans-serif, sans-serif",
        },
        elements: {
          card: "shadow-window border border-[#DCD8CF] rounded-[18px]",
          formButtonPrimary:
            "bg-[#FF5C55] hover:bg-[#E94B44] text-white font-bold shadow-sm",
          footerActionLink: "text-[#CC302B] hover:text-[#FF5C55] font-semibold",
        },
      }}
    >
      {children}
    </ClerkProvider>
  );
}
