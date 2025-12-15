import { Head, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { type SharedData } from '@/types';
import { 
    MapPin, 
    Mountain, 
    Waves, 
    Sun, 
    CloudRain, 
    Trees, 
    Building2,
    Droplets,
    Wind,
    Thermometer
} from 'lucide-react';

export default function Geography() {
    const { translations } = usePage<SharedData>().props;
    const t = (key: string, fallback?: string) => getTranslation(translations?.frontend, key, fallback);

    const geographicFeatures = [
        {
            icon: Droplets,
            title: t('geography.features.indus.title', 'Indus River'),
            description: t('geography.features.indus.desc', 'The lifeline of Sindh, one of the longest rivers in Asia, flowing through the entire province'),
            details: [
                t('geography.features.indus.details.1', 'Length: ~3,180 km (total)'),
                t('geography.features.indus.details.2', 'Supports agriculture and economy'),
                t('geography.features.indus.details.3', 'Rich delta ecosystem'),
                t('geography.features.indus.details.4', 'Historical significance in civilization')
            ],
            color: 'from-blue-500 to-cyan-500'
        },
        {
            icon: Mountain,
            title: t('geography.features.thar.title', 'Thar Desert'),
            description: t('geography.features.thar.desc', 'The Great Indian Desert extends into eastern Sindh, creating unique landscapes'),
            details: [
                t('geography.features.thar.details.1', 'Area: ~200,000 km² (total)'),
                t('geography.features.thar.details.2', 'Unique desert ecosystem'),
                t('geography.features.thar.details.3', 'Traditional desert communities'),
                t('geography.features.thar.details.4', 'Rich in minerals and resources')
            ],
            color: 'from-yellow-500 to-orange-500'
        },
        {
            icon: Waves,
            title: t('geography.features.coast.title', 'Arabian Sea Coast'),
            description: t('geography.features.coast.desc', 'Sindh has a long coastline along the Arabian Sea, home to major ports and beaches'),
            details: [
                t('geography.features.coast.details.1', 'Coastline: ~270 km'),
                t('geography.features.coast.details.2', 'Major ports: Karachi, Port Qasim'),
                t('geography.features.coast.details.3', 'Mangrove forests'),
                t('geography.features.coast.details.4', 'Rich marine biodiversity')
            ],
            color: 'from-teal-500 to-blue-500'
        },
        {
            icon: Trees,
            title: t('geography.features.plains.title', 'Fertile Plains'),
            description: t('geography.features.plains.desc', 'Vast agricultural plains irrigated by the Indus River system'),
            details: [
                t('geography.features.plains.details.1', 'Major agricultural region'),
                t('geography.features.plains.details.2', 'Extensive canal network'),
                t('geography.features.plains.details.3', 'Cotton, wheat, rice cultivation'),
                t('geography.features.plains.details.4', 'Food basket of Pakistan')
            ],
            color: 'from-green-500 to-emerald-500'
        }
    ];

    const majorCities = [
        {
            name: t('geography.cities.karachi.name', 'Karachi'),
            title: t('geography.cities.karachi.title', 'Provincial Capital'),
            description: t('geography.cities.karachi.desc', 'Pakistan\'s largest city and economic hub, home to over 20 million people'),
            population: '20M+',
            features: [
                t('geography.cities.karachi.features.1', 'Major seaport and financial center'),
                t('geography.cities.karachi.features.2', 'Industrial and commercial hub'),
                t('geography.cities.karachi.features.3', 'Diverse multicultural population')
            ]
        },
        {
            name: t('geography.cities.hyderabad.name', 'Hyderabad'),
            title: t('geography.cities.hyderabad.title', 'Second Largest City'),
            description: t('geography.cities.hyderabad.desc', 'Historic city known for education, culture, and traditional crafts'),
            population: '2M+',
            features: [
                t('geography.cities.hyderabad.features.1', 'Educational institutions'),
                t('geography.cities.hyderabad.features.2', 'Handicrafts and bangles'),
                t('geography.cities.hyderabad.features.3', 'Historical landmarks')
            ]
        },
        {
            name: t('geography.cities.sukkur.name', 'Sukkur'),
            title: t('geography.cities.sukkur.title', 'Northern Hub'),
            description: t('geography.cities.sukkur.desc', 'Important trading center with the famous Sukkur Barrage'),
            population: '600K+',
            features: [
                t('geography.cities.sukkur.features.1', 'Sukkur Barrage (Lansdowne Bridge)'),
                t('geography.cities.sukkur.features.2', 'Trade and commerce center'),
                t('geography.cities.sukkur.features.3', 'Strategic location')
            ]
        },
        {
            name: t('geography.cities.larkana.name', 'Larkana'),
            title: t('geography.cities.larkana.title', 'Historical Significance'),
            description: t('geography.cities.larkana.desc', 'Gateway to Mohenjo-daro, ancient civilization site'),
            population: '500K+',
            features: [
                t('geography.cities.larkana.features.1', 'Near Mohenjo-daro ruins'),
                t('geography.cities.larkana.features.2', 'Agricultural center'),
                t('geography.cities.larkana.features.3', 'Cultural heritage')
            ]
        }
    ];

    const climate = {
        summer: {
            temp: '35-45°C',
            description: t('geography.climate.summer', 'Hot and dry summers, especially in interior regions. Coastal areas are moderated by sea breeze.')
        },
        winter: {
            temp: '10-25°C',
            description: t('geography.climate.winter', 'Mild winters with pleasant weather. Occasional cold waves in northern districts.')
        },
        monsoon: {
            temp: '30-40°C',
            description: t('geography.climate.monsoon', 'Monsoon season from July to September brings rainfall, crucial for agriculture.')
        }
    };

    const naturalResources = [
        {
            title: t('geography.resources.agriculture.title', 'Agriculture'),
            description: t('geography.resources.agriculture.desc', 'Cotton, rice, wheat, sugarcane, and various fruits and vegetables')
        },
        {
            title: t('geography.resources.minerals.title', 'Minerals'),
            description: t('geography.resources.minerals.desc', 'Coal reserves in Thar Desert, limestone, and other minerals')
        },
        {
            title: t('geography.resources.marine.title', 'Marine Resources'),
            description: t('geography.resources.marine.desc', 'Rich fishing grounds and marine biodiversity along the coast')
        },
        {
            title: t('geography.resources.energy.title', 'Energy Potential'),
            description: t('geography.resources.energy.desc', 'Wind and solar energy potential, especially in coastal and desert areas')
        }
    ];

    return (
        <FontProvider>
            <PublicLayout>
            <Head title={t('geography.title', 'Geography of Sindh')} />

            {/* Hero Section */}
            <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-secondary/10">
                <div className="container mx-auto px-4 py-20 md:py-28">
                    <div className="max-w-4xl mx-auto text-center space-y-6">
                        <Badge variant="secondary" className="px-4 py-1.5">
                            <MapPin className="h-3 w-3 me-2 inline" />
                            {t('geography.hero.badge', 'Diverse Landscapes')}
                        </Badge>
                        
                        <h1 className="text-4xl md:text-6xl font-bold leading-tight">
                            {t('geography.hero.title', 'Geography of Sindh')}
                        </h1>
                        
                        <p className="text-xl text-muted-foreground leading-relaxed">
                            {t('geography.hero.subtitle', 'From the mighty Indus River to the Thar Desert, from the Arabian Sea coast to fertile plains - explore the diverse geography that shapes life in Sindh.')}
                        </p>
                    </div>
                </div>
            </section>

            {/* Overview */}
            <section className="container mx-auto px-4 py-16">
                <div className="max-w-4xl mx-auto">
                    <Card>
                        <CardContent className="p-8 md:p-12 space-y-6">
                            <div className="grid md:grid-cols-3 gap-6 mb-6">
                                <div className="text-center p-4 bg-muted/50 rounded-lg">
                                    <div className="text-3xl font-bold text-primary mb-2">140,914 km²</div>
                                    <div className="text-sm text-muted-foreground">{t('geography.stats.area', 'Total Area')}</div>
                                </div>
                                <div className="text-center p-4 bg-muted/50 rounded-lg">
                                    <div className="text-3xl font-bold text-primary mb-2">55.6M</div>
                                    <div className="text-sm text-muted-foreground">{t('geography.stats.population', 'Population')}</div>
                                </div>
                                <div className="text-center p-4 bg-muted/50 rounded-lg">
                                    <div className="text-3xl font-bold text-primary mb-2">29</div>
                                    <div className="text-sm text-muted-foreground">{t('geography.stats.districts', 'Districts')}</div>
                                </div>
                            </div>
                            <p className="text-lg leading-relaxed">
                                {t('geography.overview.p1', 'Sindh is located in the southeastern part of Pakistan, bordered by Punjab and Balochistan provinces, with India to the east and the Arabian Sea to the south. It is Pakistan\'s third-largest province by area and second-largest by population.')}
                            </p>
                            <p className="text-lg leading-relaxed">
                                {t('geography.overview.p2', 'The province is characterized by diverse geography - from the Indus River that flows through its heart, to the arid Thar Desert in the east, and the coastal plains along the Arabian Sea.')}
                            </p>
                        </CardContent>
                    </Card>
                </div>
            </section>

            {/* Geographic Features */}
            <section className="bg-muted/30 py-20">
                <div className="container mx-auto px-4">
                    <div className="text-center mb-16">
                        <h2 className="text-3xl md:text-4xl font-bold mb-4">
                            {t('geography.features.title', 'Geographic Features')}
                        </h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                            {t('geography.features.subtitle', 'Natural landmarks that define Sindh\'s landscape')}
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6">
                        {geographicFeatures.map((feature, index) => (
                            <Card key={index} className="hover:shadow-lg transition-all duration-300">
                                <CardHeader>
                                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${feature.color} flex items-center justify-center mb-4`}>
                                        <feature.icon className="h-6 w-6 text-white" />
                                    </div>
                                    <CardTitle className="text-xl">{feature.title}</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <p className="text-muted-foreground">{feature.description}</p>
                                    <ul className="space-y-2">
                                        {feature.details.map((detail, idx) => (
                                            <li key={idx} className="flex items-start text-sm">
                                                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 me-2 flex-shrink-0"></div>
                                                <span>{detail}</span>
                                            </li>
                                        ))}
                                    </ul>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>

            {/* Climate */}
            <section className="container mx-auto px-4 py-20">
                <div className="text-center mb-12">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">
                        {t('geography.climate.title', 'Climate')}
                    </h2>
                    <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                        {t('geography.climate.subtitle', 'Sindh experiences a hot desert climate with seasonal variations')}
                    </p>
                </div>

                <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto">
                    <Card className="hover:shadow-lg transition-all duration-300">
                        <CardHeader>
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center mb-4">
                                <Sun className="h-6 w-6 text-white" />
                            </div>
                            <CardTitle>{t('geography.climate.summer_title', 'Summer')}</CardTitle>
                            <Badge variant="secondary" className="w-fit">{climate.summer.temp}</Badge>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">{climate.summer.description}</p>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-all duration-300">
                        <CardHeader>
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center mb-4">
                                <Thermometer className="h-6 w-6 text-white" />
                            </div>
                            <CardTitle>{t('geography.climate.winter_title', 'Winter')}</CardTitle>
                            <Badge variant="secondary" className="w-fit">{climate.winter.temp}</Badge>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">{climate.winter.description}</p>
                        </CardContent>
                    </Card>

                    <Card className="hover:shadow-lg transition-all duration-300">
                        <CardHeader>
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-green-500 to-teal-500 flex items-center justify-center mb-4">
                                <CloudRain className="h-6 w-6 text-white" />
                            </div>
                            <CardTitle>{t('geography.climate.monsoon_title', 'Monsoon')}</CardTitle>
                            <Badge variant="secondary" className="w-fit">{climate.monsoon.temp}</Badge>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">{climate.monsoon.description}</p>
                        </CardContent>
                    </Card>
                </div>
            </section>

            {/* Major Cities */}
            <section className="bg-gradient-to-br from-primary/10 via-background to-secondary/10 py-20">
                <div className="container mx-auto px-4">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold mb-4">
                            {t('geography.cities.title', 'Major Cities')}
                        </h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                            {t('geography.cities.subtitle', 'Urban centers driving Sindh\'s growth and development')}
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 max-w-6xl mx-auto">
                        {majorCities.map((city, index) => (
                            <Card key={index} className="hover:shadow-lg transition-all duration-300">
                                <CardHeader>
                                    <div className="flex justify-between items-start mb-2">
                                        <div>
                                            <CardTitle className="text-2xl mb-1">{city.name}</CardTitle>
                                            <p className="text-sm text-muted-foreground">{city.title}</p>
                                        </div>
                                        <Badge variant="secondary" className="text-lg px-3 py-1">
                                            <Building2 className="h-4 w-4 me-1 inline" />
                                            {city.population}
                                        </Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-4">
                                    <p className="text-muted-foreground">{city.description}</p>
                                    <div className="space-y-2">
                                        {city.features.map((feature, idx) => (
                                            <div key={idx} className="flex items-start text-sm">
                                                <div className="w-1.5 h-1.5 rounded-full bg-primary mt-2 me-2 flex-shrink-0"></div>
                                                <span>{feature}</span>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </div>
            </section>

            {/* Natural Resources */}
            <section className="container mx-auto px-4 py-20">
                <div className="text-center mb-12">
                    <h2 className="text-3xl md:text-4xl font-bold mb-4">
                        {t('geography.resources.title', 'Natural Resources')}
                    </h2>
                    <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                        {t('geography.resources.subtitle', 'Abundant resources supporting the economy')}
                    </p>
                </div>

                <div className="grid md:grid-cols-2 gap-6 max-w-4xl mx-auto">
                    {naturalResources.map((resource, index) => (
                        <Card key={index} className="hover:shadow-lg transition-all duration-300">
                            <CardHeader>
                                <CardTitle className="text-xl">{resource.title}</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <p className="text-muted-foreground leading-relaxed">
                                    {resource.description}
                                </p>
                            </CardContent>
                        </Card>
                    ))}
                </div>
            </section>
        </PublicLayout>
        </FontProvider>
    );
}
