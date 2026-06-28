import React from 'react';
import { Head } from '@inertiajs/react';
import { AnimatedSection, FadeIn } from '@/components/Frontend/AnimatedSection';

interface Props {
  page: {
    title: string;
    content: string;
  };
}

export default function Home({ page }: Props) {
  return (
    <>
      <Head title={page.title} />

      <div className="min-h-screen bg-white dark:bg-gray-900">
        <AnimatedSection className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12" parallax={40}>
          <FadeIn direction="up" delay={0}>
            <div className="text-center">
              <h1 className="text-4xl font-bold text-gray-900 dark:text-white mb-6">
                {page.title}
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-400 max-w-3xl mx-auto">
                {page.content}
              </p>
            </div>
          </FadeIn>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            <FadeIn direction="up" delay={0.05}>
              <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Welcome</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  This is your new website powered by our CMS.
                </p>
              </div>
            </FadeIn>

            <FadeIn direction="up" delay={0.1}>
              <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Get Started</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Create pages, posts, and dynamic content to build your site.
                </p>
              </div>
            </FadeIn>

            <FadeIn direction="up" delay={0.15}>
              <div className="bg-gray-50 dark:bg-gray-800 p-6 rounded-lg">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">Customize</h3>
                <p className="text-gray-600 dark:text-gray-400">
                  Use the page builder to create beautiful layouts.
                </p>
              </div>
            </FadeIn>
          </div>
        </AnimatedSection>
      </div>
    </>
  );
}