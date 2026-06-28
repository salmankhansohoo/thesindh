import React from 'react';
import { Head, Link } from '@inertiajs/react';
import { Button } from '@/components/ui/button';
import { Home, ArrowLeft, Ghost } from 'lucide-react';
import AnimatedSection, { FadeIn } from '@/components/Frontend/AnimatedSection';
import FontProvider from '@/components/Frontend/FontProvider';

interface Props {
  error?: string;
}

export default function NotFound({ error = 'The sands have shifted.' }: Props) {
  return (
    <FontProvider>
      <Head title="404 - Essence Not Found" />

      <div className="min-h-screen flex items-center justify-center relative overflow-hidden bg-[#000010]">
        {/* Cinematic Background */}
        <div className="absolute inset-0 z-0">
          <div className="absolute inset-0 bg-jewel-gradient opacity-60"></div>
          <div className="absolute inset-0 bg-[url('/images/sindh/culture/ajrak-pattern.png')] opacity-10 mix-blend-overlay bg-fixed bg-repeat bg-[length:200px_200px]"></div>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_#000010_100%)] opacity-80"></div>
        </div>

        <div className="relative z-10 max-w-2xl w-full text-center px-6">
          <AnimatedSection className="space-y-8">
            <FadeIn direction="down">
              <div className="relative inline-block">
                <h1 className="text-[12rem] md:text-[16rem] font-serif font-black text-white/5 leading-none select-none tracking-tighter">
                  404
                </h1>
                <div className="absolute inset-0 flex items-center justify-center">
                  <Ghost className="h-24 w-24 text-[#DAA520] animate-pulse opacity-50" />
                </div>
              </div>
            </FadeIn>

            <div className="space-y-4">
              <FadeIn direction="up" delay={0.2}>
                <h2 className="text-4xl md:text-6xl font-serif font-black text-white tracking-tight">
                  {error}
                </h2>
              </FadeIn>

              <FadeIn direction="up" delay={0.3}>
                <p className="text-xl md:text-2xl text-white/60 font-medium italic max-w-lg mx-auto leading-relaxed">
                  The path you travel has vanished like a mirage in the Thar desert.
                </p>
              </FadeIn>
            </div>

            <FadeIn direction="up" delay={0.4}>
              <div className="flex flex-col sm:flex-row gap-6 justify-center items-center pt-8">
                <Button asChild className="bg-jewel-gradient hover:scale-105 active:scale-95 text-white px-10 py-7 rounded-lg font-black text-xs uppercase tracking-[0.3em] transition-all shadow-2xl border-0">
                  <Link href="/">
                    <Home className="h-4 w-4 mr-3" />
                    Return Home
                  </Link>
                </Button>

                <button
                  onClick={() => window.history.back()}
                  className="flex items-center gap-3 px-10 py-5 rounded-lg bg-white/5 backdrop-blur-xl border border-white/10 text-white/70 hover:text-white hover:bg-white/10 transition-all font-black text-xs uppercase tracking-[0.3em]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Go Back
                </button>
              </div>
            </FadeIn>
          </AnimatedSection>
        </div>

        {/* Ambient Decorative Element */}
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 text-white/10 text-[10px] uppercase font-black tracking-[1em] whitespace-nowrap">
          The Sindh Cultural Encyclopedia
        </div>
      </div>
    </FontProvider>
  );
} 