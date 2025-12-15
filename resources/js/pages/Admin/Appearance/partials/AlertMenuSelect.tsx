import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
    Select,
    SelectTrigger,
    SelectContent,
    SelectItem,
    SelectValue,
} from '@/components/ui/select';

type Menu = {
    id: number;
    name: string;
    type: string;
    slug: string;
};

export default function AlertMenuSelect({
    menus,
    selectedMenuId,
    onSelect,
    onCreateMenu,
}: {
    menus: Menu[];
    selectedMenuId: number | null;
    onSelect: (value: string) => void;
    onCreateMenu: () => void;
}) {
    return (
        <Alert className="w-full mb-4">
            <AlertDescription>
                <div className="flex flex-col md:flex-row md:items-center gap-2">
                    <div className="flex items-center gap-2">
                        <span className="whitespace-nowrap">Select a menu to edit:</span>
                        <Select value={selectedMenuId ? String(selectedMenuId) : ''} onValueChange={onSelect}>
                            <SelectTrigger className="min-w-[160px]">
                                <SelectValue placeholder="Select a menu" />
                            </SelectTrigger>
                            <SelectContent>
                                {menus.map(menu => (
                                    <SelectItem key={menu.id} value={String(menu.id)}>
                                        {menu.name} ({menu.type})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <span className="hidden md:inline-block">or</span>
                    <Button onClick={onCreateMenu}>
                        Create Menu
                    </Button>
                    <span className="hidden md:inline-block">Do not forget to save your changes!</span>
                </div>
            </AlertDescription>
        </Alert>
    );
}
