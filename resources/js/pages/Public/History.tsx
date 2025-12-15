import { Head, usePage } from '@inertiajs/react';
import PublicLayout from '@/layouts/PublicLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import FontProvider from '@/components/Frontend/FontProvider';
import { getTranslation } from '@/utils/translation';
import { type SharedData } from '@/types';
import { Calendar, MapPin, Users, Landmark, Book, Crown, Sword, Star } from 'lucide-react';

export default function History() {
    const { translations } = usePage<SharedData>().props;

    const timeline = [
        {
            period: getTranslation(translations?.frontend, 'history.timeline.indus.period', '3300-1300 BCE'),
            title: getTranslation(translations?.frontend, 'history.timeline.indus.title', 'Indus Valley Civilization'),
            description: getTranslation(translations?.frontend, 'history.timeline.indus.desc', 'One of the world\'s oldest urban civilizations flourished in Sindh. Mohenjo-daro was a major city with advanced urban planning, drainage systems, and architecture.'),
            icon: Landmark,
            color: 'from-amber-500 to-orange-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.vedic.period', '1500-500 BCE'),
            title: getTranslation(translations?.frontend, 'history.timeline.vedic.title', 'Vedic Period'),
            description: getTranslation(translations?.frontend, 'history.timeline.vedic.desc', 'The region witnessed the composition of ancient Vedic texts and the development of early Hindu culture along the Sindhu (Indus) River.'),
            icon: Book,
            color: 'from-blue-500 to-cyan-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.achaemenid.period', '6th Century BCE'),
            title: getTranslation(translations?.frontend, 'history.timeline.achaemenid.title', 'Achaemenid Empire'),
            description: getTranslation(translations?.frontend, 'history.timeline.achaemenid.desc', 'Sindh became part of the Persian Achaemenid Empire under Darius I, connecting it to a vast ancient civilization.'),
            icon: Crown,
            color: 'from-purple-500 to-pink-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.alexander.period', '326 BCE'),
            title: getTranslation(translations?.frontend, 'history.timeline.alexander.title', 'Alexander\'s Invasion'),
            description: getTranslation(translations?.frontend, 'history.timeline.alexander.desc', 'Alexander the Great invaded the region, fighting the famous Battle of the Hydaspes before retreating through Sindh.'),
            icon: Sword,
            color: 'from-red-500 to-rose-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.umayyad.period', '711 CE'),
            title: getTranslation(translations?.frontend, 'history.timeline.umayyad.title', 'Arab Conquest'),
            description: getTranslation(translations?.frontend, 'history.timeline.umayyad.desc', 'Muhammad bin Qasim conquered Sindh, bringing Islam to the region and establishing Arab rule. This marked a significant turning point in Sindh\'s history.'),
            icon: Star,
            color: 'from-green-500 to-emerald-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.samma.period', '14th-16th Century'),
            title: getTranslation(translations?.frontend, 'history.timeline.samma.title', 'Samma Dynasty'),
            description: getTranslation(translations?.frontend, 'history.timeline.samma.desc', 'The Samma Dynasty ruled Sindh with their capital at Thatta, promoting Sindhi culture, literature, and architecture.'),
            icon: Crown,
            color: 'from-indigo-500 to-blue-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.mughal.period', '16th-18th Century'),
            title: getTranslation(translations?.frontend, 'history.timeline.mughal.title', 'Mughal Era'),
            description: getTranslation(translations?.frontend, 'history.timeline.mughal.desc', 'Sindh became part of the Mughal Empire, experiencing cultural flourishing and economic prosperity under Mughal rule.'),
            icon: Landmark,
            color: 'from-yellow-500 to-amber-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.british.period', '1843-1947'),
            title: getTranslation(translations?.frontend, 'history.timeline.british.title', 'British Colonial Period'),
            description: getTranslation(translations?.frontend, 'history.timeline.british.desc', 'After the Battle of Miani, Sindh came under British rule. This period saw modernization but also resistance movements.'),
            icon: Users,
            color: 'from-slate-500 to-gray-500'
        },
        {
            period: getTranslation(translations?.frontend, 'history.timeline.pakistan.period', '1947-Present'),
            title: getTranslation(translations?.frontend, 'history.timeline.pakistan.title', 'Part of Pakistan'),
            description: getTranslation(translations?.frontend, 'history.timeline.pakistan.desc', 'After partition, Sindh became a province of Pakistan. Karachi served as Pakistan\'s first capital, and Sindh continues to be economically vital.'),
            icon: MapPin,
            color: 'from-emerald-500 to-teal-500'
        }
    ];

    const historicalSites = [
        {
            name: getTranslation(translations?.frontend, 'history.sites.mohenjo.name', 'Mohenjo-daro'),
            description: getTranslation(translations?.frontend, 'history.sites.mohenjo.desc', 'UNESCO World Heritage Site, one of the largest settlements of the ancient Indus Valley Civilization'),
            period: getTranslation(translations?.frontend, 'history.sites.mohenjo.period', '2500 BCE'),
            location: getTranslation(translations?.frontend, 'history.sites.mohenjo.location', 'Larkana District')
        },
        {
            name: getTranslation(translations?.frontend, 'history.sites.makli.name', 'Makli Necropolis'),
            description: getTranslation(translations?.frontend, 'history.sites.makli.desc', 'One of the largest funerary sites in the world, UNESCO World Heritage Site'),
            period: getTranslation(translations?.frontend, 'history.sites.makli.period', '14th-18th Century'),
            location: getTranslation(translations?.frontend, 'history.sites.makli.location', 'Thatta')
        },
        {
            name: getTranslation(translations?.frontend, 'history.sites.ranikot.name', 'Ranikot Fort'),
            description: getTranslation(translations?.frontend, 'history.sites.ranikot.desc', 'The largest fort in the world, known as the "Great Wall of Sindh"'),
            period: getTranslation(translations?.frontend, 'history.sites.ranikot.period', '17th Century'),
            location: getTranslation(translations?.frontend, 'history.sites.ranikot.location', 'Jamshoro District')
        },
        {
            name: getTranslation(translations?.frontend, 'history.sites.chaukhandi.name', 'Chaukhandi Tombs'),
            description: getTranslation(translations?.frontend, 'history.sites.chaukhandi.desc', 'Remarkable sandstone tombs with intricate geometric patterns'),
            period: getTranslation(translations?.frontend, 'history.sites.chaukhandi.period', '15th-18th Century'),
            location: getTranslation(translations?.frontend, 'history.sites.chaukhandi.location', 'Karachi')
        }
    ];

    return (
        <FontProvider>
            <PublicLayout>
                <Head title={getTranslation(translations?.frontend, 'history.title', 'History of Sindh')} />

                {/* Hero Section */}
                <section className="relative overflow-hidden bg-gradient-to-br from-primary/10 via-background to-secondary/10">
                    <div className="absolute inset-0 opacity-20">
                        <img
                            src="/images/sindh/history/mohenjo-daro.png"
                            alt="Ancient Sindh"
                            className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-b from-background/80 via-background/60 to-background"></div>
                    </div>
                    <div className="container mx-auto px-4 py-20 md:py-28 relative z-10">
                        <div className="max-w-4xl mx-auto text-center space-y-6">
                            <Badge variant="secondary" className="px-4 py-1.5">
                                <Calendar className="h-3 w-3 me-2 inline" />
                                {getTranslation(translations?.frontend, 'history.hero.badge', '5000+ Years of History')}
                            </Badge>

                            <h1 className="text-4xl md:text-6xl font-bold leading-tight">
                                {getTranslation(translations?.frontend, 'history.hero.title', 'History of Sindh')}
                            </h1>

                            <p className="text-xl text-muted-foreground leading-relaxed">
                                {getTranslation(translations?.frontend, 'history.hero.subtitle', 'Journey through millennia of civilization, from the ancient Indus Valley to modern Pakistan. Discover the rich tapestry of cultures, empires, and events that shaped Sindh.')}
                            </p>
                        </div>
                    </div>
                </section>

                {/* Introduction */}
                <section className="container mx-auto px-4 py-16">
                    <div className="max-w-4xl mx-auto">
                        <Card>
                            <CardContent className="p-8 md:p-12 space-y-6">
                                <p className="text-lg leading-relaxed">
                                    {getTranslation(translations?.frontend, 'history.intro.p1', 'Sindh is one of the cradles of human civilization, home to the ancient Indus Valley Civilization that flourished over 5,000 years ago. The region has witnessed the rise and fall of countless empires, dynasties, and kingdoms.')}
                                </p>
                                <p className="text-lg leading-relaxed">
                                    {getTranslation(translations?.frontend, 'history.intro.p2', 'From the sophisticated urban planning of Mohenjo-daro to the Islamic architecture of Thatta, from Persian influences to Mughal grandeur, Sindh\'s history is a testament to human achievement and cultural diversity.')}
                                </p>
                                <p className="text-lg leading-relaxed">
                                    {getTranslation(translations?.frontend, 'history.intro.p3', 'The name "Sindh" derives from the Sanskrit word "Sindhu," meaning river, referring to the mighty Indus River that has been the lifeblood of this region throughout history.')}
                                </p>
                            </CardContent>
                        </Card>
                    </div>
                </section>

                {/* Timeline */}
                <section className="bg-muted/30 py-20">
                    <div className="container mx-auto px-4">
                        <div className="text-center mb-16">
                            <h2 className="text-3xl md:text-4xl font-bold mb-4">
                                {getTranslation(translations?.frontend, 'history.timeline.title', 'Historical Timeline')}
                            </h2>
                            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                                {getTranslation(translations?.frontend, 'history.timeline.subtitle', 'A journey through the major periods and events in Sindh\'s history')}
                            </p>
                        </div>

                        <div className="max-w-5xl mx-auto space-y-8">
                            {timeline.map((event, index) => (
                                <Card key={index} className="group hover:shadow-lg transition-all duration-300">
                                    <CardContent className="p-0">
                                        <div className="flex flex-col md:flex-row">
                                            <div className={`md:w-48 p-6 bg-gradient-to-br ${event.color} text-white flex flex-col justify-center items-center md:items-start space-y-2`}>
                                                <event.icon className="h-8 w-8 mb-2" />
                                                <div className="font-bold text-lg">{event.period}</div>
                                            </div>
                                            <div className="flex-1 p-6 space-y-3">
                                                <h3 className="text-2xl font-bold">{event.title}</h3>
                                                <p className="text-muted-foreground leading-relaxed">
                                                    {event.description}
                                                </p>
                                                {index === 0 && (
                                                    <div className="mt-4 rounded-lg overflow-hidden">
                                                        <img
                                                            src="/images/sindh/history/indus-valley.png"
                                                            alt="Indus Valley Civilization"
                                                            className="w-full h-48 object-cover"
                                                        />
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>
                    </div>
                </section>

                {/* Historical Sites */}
                <section className="container mx-auto px-4 py-20">
                    <div className="text-center mb-12">
                        <h2 className="text-3xl md:text-4xl font-bold mb-4">
                            {getTranslation(translations?.frontend, 'history.sites.title', 'Historic Sites')}
                        </h2>
                        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
                            {getTranslation(translations?.frontend, 'history.sites.subtitle', 'UNESCO World Heritage Sites and ancient monuments')}
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
                        {historicalSites.map((site, index) => (
                            <Card key={index} className="hover:shadow-lg transition-all duration-300">
                                <CardHeader>
                                    <div className="flex justify-between items-start mb-2">
                                        <CardTitle className="text-xl">{site.name}</CardTitle>
                                        <Badge variant="secondary">{site.period}</Badge>
                                    </div>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                    <p className="text-muted-foreground leading-relaxed">
                                        {site.description}
                                    </p>
                                    <div className="flex items-center text-sm text-muted-foreground">
                                        <MapPin className="h-4 w-4 me-2" />
                                        {site.location}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                {/* Legacy Section */}
                <section className="bg-gradient-to-br from-primary/10 via-background to-secondary/10 py-20">
                    <div className="container mx-auto px-4">
                        <div className="max-w-4xl mx-auto">
                            <Card>
                                <CardHeader>
                                    <CardTitle className="text-3xl">
                                        {getTranslation(translations?.frontend, 'history.legacy.title', 'Legacy and Impact')}
                                    </CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <p className="text-lg leading-relaxed">
                                        {getTranslation(translations?.frontend, 'history.legacy.p1', 'Sindh\'s historical legacy continues to influence modern Pakistan and the broader region. The ancient Indus script remains undeciphered, holding secrets of one of humanity\'s earliest civilizations.')}
                                    </p>
                                    <p className="text-lg leading-relaxed">
                                        {getTranslation(translations?.frontend, 'history.legacy.p2', 'The region\'s tradition of religious tolerance, evident from the coexistence of Hinduism, Buddhism, Islam, and other faiths throughout history, has shaped its cultural identity.')}
                                    </p>
                                    <p className="text-lg leading-relaxed">
                                        {getTranslation(translations?.frontend, 'history.legacy.p3', 'Today, Sindh stands as a vibrant province with a deep connection to its past, while embracing modernity and progress. Its historical sites attract scholars, archaeologists, and tourists from around the world.')}
                                    </p>
                                </CardContent>
                            </Card>
                        </div>
                    </div>
                </section>
            </PublicLayout>
        </FontProvider>
    );
}
