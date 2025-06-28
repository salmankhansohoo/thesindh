<?php

namespace App\Console\Commands;

use App\Services\DynamicRouteService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Route;

class RegisterDynamicRoutes extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'routes:register-dynamic {--list : List all registered dynamic routes}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Register dynamic public routes for content types';

    /**
     * Execute the console command.
     */
    public function handle(DynamicRouteService $dynamicRouteService)
    {
        if ($this->option('list')) {
            $this->listRoutes();
            return;
        }

        $this->info('Registering dynamic routes...');

        try {
            $dynamicRouteService->registerRoutes();
            $this->info('Dynamic routes registered successfully!');
            
            $this->listRoutes();
        } catch (\Exception $e) {
            $this->error('Failed to register dynamic routes: ' . $e->getMessage());
            return 1;
        }

        return 0;
    }

    /**
     * List all registered dynamic routes
     */
    protected function listRoutes()
    {
        $this->info("\nRegistered Dynamic Routes:");
        $this->info('========================');

        $routes = Route::getRoutes();
        $dynamicRoutes = [];

        foreach ($routes as $route) {
            $uri = $route->uri();
            $name = $route->getName();
            $methods = $route->methods();

            // Filter for dynamic routes
            if (in_array('GET', $methods) && 
                ($name && (str_starts_with($name, 'content.') || in_array($name, ['home', 'blog', 'page.show', 'post.show']))) ||
                str_contains($uri, '{identifier}') ||
                str_contains($uri, '{slug}')) {
                
                $dynamicRoutes[] = [
                    'method' => implode('|', $methods),
                    'uri' => $uri,
                    'name' => $name,
                    'action' => $route->getActionName(),
                ];
            }
        }

        if (empty($dynamicRoutes)) {
            $this->warn('No dynamic routes found.');
            return;
        }

        $headers = ['Method', 'URI', 'Name', 'Action'];
        $this->table($headers, $dynamicRoutes);
    }
} 