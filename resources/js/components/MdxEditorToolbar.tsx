import React from 'react';
import {
    BlockTypeSelect,
    BoldItalicUnderlineToggles,
    CreateLink,
    InsertCodeBlock,
    InsertImage,
    InsertTable,
    InsertThematicBreak,
    ListsToggle,
    Separator,
    StrikeThroughSupSubToggles,
    UndoRedo,
} from '@mdxeditor/editor';

export default function MdxEditorToolbar() {
    return (
        <>
            <UndoRedo />
            <Separator />
            <BoldItalicUnderlineToggles />
            <StrikeThroughSupSubToggles />
            <Separator />
            <BlockTypeSelect />
            <Separator />
            <ListsToggle />
            <Separator />
            <CreateLink />
            <InsertImage />
            <InsertTable />
            <InsertThematicBreak />
            <InsertCodeBlock />
        </>
    );
}
