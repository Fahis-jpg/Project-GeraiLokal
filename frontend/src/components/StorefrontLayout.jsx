import Navbar from './Navbar';
import Footer from './Footer';

export default function StorefrontLayout({
  children,
  bumdesProfile,
  navbarProps,
  onNavigatePage,
  onOpenModal,
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FFFDF8] text-[#12213E]">
      <Navbar
        {...navbarProps}
        onNavigatePage={onNavigatePage}
        onOpenAboutModal={() => onOpenModal('about')}
      />

      <main className="flex-1">{children}</main>

      <Footer
        bumdesProfile={bumdesProfile}
        onNavigatePage={onNavigatePage}
        onOpenModal={onOpenModal}
      />
    </div>
  );
}