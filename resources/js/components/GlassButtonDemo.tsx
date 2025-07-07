import React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export default function GlassButtonDemo() {
  return (
    <div className="p-8 space-y-8">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Glass Effect Buttons</h1>
        <p className="text-lg text-muted-foreground">
          Buttons with glass effect borders and animated blurred dots
        </p>
      </div>

      {/* Standard Button Variants with Glass Effect */}
      <Card>
        <CardHeader>
          <CardTitle>Standard Button Variants (Updated with Glass Effect)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <Button variant="default">Default</Button>
            <Button variant="destructive">Destructive</Button>
            <Button variant="outline">Outline</Button>
            <Button variant="secondary">Secondary</Button>
            <Button variant="ghost">Ghost</Button>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <Button variant="default" size="sm">Small</Button>
            <Button variant="default" size="lg">Large</Button>
            <Button variant="default" size="icon">🚀</Button>
          </div>
        </CardContent>
      </Card>

      {/* Legacy Button Classes */}
      <Card>
        <CardHeader>
          <CardTitle>Legacy Button Classes (Updated with Glass Effect)</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <button className="btn-primary">Primary Legacy</button>
            <button className="btn-secondary">Secondary Legacy</button>
            <button className="btn-primary-outline">Outline Legacy</button>
            <button className="btn-danger">Danger Legacy</button>
          </div>
          
          <div className="flex flex-wrap gap-4">
            <button className="btn-primary btn-sm">Small Legacy</button>
            <button className="btn-secondary btn-sm">Small Secondary</button>
          </div>
        </CardContent>
      </Card>

      {/* Dark Mode Demo */}
      <Card className="dark:bg-gray-800">
        <CardHeader>
          <CardTitle>Dark Mode Demo</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-4">
            <Button variant="default">Default Dark</Button>
            <Button variant="outline">Outline Dark</Button>
            <button className="btn-primary">Primary Dark</button>
            <button className="btn-secondary">Secondary Dark</button>
          </div>
        </CardContent>
      </Card>

      {/* Interactive Demo */}
      <Card>
        <CardHeader>
          <CardTitle>Interactive Demo - Hover to See Animated Dots</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground mb-4">
            Hover over any button to see the animated blurred dots moving around the border
          </p>
          <div className="flex flex-wrap gap-4">
            <Button variant="default" className="min-w-[120px]">Hover Me</Button>
            <Button variant="outline" className="min-w-[120px]">Hover Me</Button>
            <button className="btn-primary min-w-[120px]">Hover Me</button>
            <button className="btn-secondary min-w-[120px]">Hover Me</button>
          </div>
        </CardContent>
      </Card>

      {/* Feature Explanation */}
      <Card>
        <CardHeader>
          <CardTitle>Glass Effect Features</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <h4 className="font-semibold mb-2">✨ Glass Border Effect</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Semi-transparent white borders</li>
                <li>• Backdrop blur for glass effect</li>
                <li>• Subtle inner glow</li>
                <li>• Works in both light and dark modes</li>
              </ul>
            </div>
            <div>
              <h4 className="font-semibold mb-2">🎯 Animated Dots</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• 8 animated dots around the border</li>
                <li>• Blurred effect for soft appearance</li>
                <li>• Smooth movement animation</li>
                <li>• Different timing for each dot</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
} 