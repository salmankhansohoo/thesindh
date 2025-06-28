<div class="icons-grid" id="icons-grid">
    @foreach($icons as $icon)
        <div class="icon-item" data-name="{{ $icon['name'] }}" data-display-name="{{ $icon['display_name'] }}">
            <div class="icon-svg">
                {!! $icon['svg_html'] !!}
            </div>
            <div class="icon-name">{{ $icon['display_name'] }}</div>
        </div>
    @endforeach
</div> 