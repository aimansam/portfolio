# frozen_string_literal: true

# Reads posts the way GitHub and Obsidian do. Chirpy's default engine (kramdown) turns text containing "|"
# into a table, restarts numbered lists after a code block, and lets raw HTML such as <script> run.
# The output keeps the markup that Chirpy's templates (_includes/refactor-content.html) and styles look for.

require "cgi"
require "commonmarker"
require "rouge"

class Jekyll::Converters::Markdown::GitHub
  OPTIONS = {
    parse: { smart: true },
    render: { escape: true, hardbreaks: false },
    extension: {
      table: true, strikethrough: true, autolink: true, tasklist: true,
      footnotes: true, ofm_callouts: true, tagfilter: false, header_ids: ""
    }
  }.freeze

  # HTML that works in posts. Everything else is shown as text.
  TAGS = %r{&lt;(?:/?(?:details|summary|kbd|mark|sub|sup|br)|details open) ?/?&gt;}
  CODE = %r{<pre>.*?</pre>|<code.*?</code>}m

  CALLOUT = %r{<div class="callout" data-callout="([^"]*)"[^>]*>\s*<div class="callout-title">((?:(?!</?div).)*)</div>\s*(?:<div class="callout-content">((?:(?!<div).)*?)</div>\s*)?</div>}m
  # The theme has four styles; any other type looks like "info".
  STYLES = {
    "tip" => %w[tip hint success check done],
    "warning" => %w[warning attention important],
    "danger" => %w[danger caution error bug failure fail missing]
  }.freeze

  # Defanged addresses such as http://evil[.]com stay plain text.
  DEFANGED = %r{<a href="[^"]*(?:%5B|\[)(?:\.|:|dot)(?:%5D|\])[^"]*">([^<]*)</a>}i

  def initialize(_config); end

  def convert(content)
    html = Commonmarker.to_html(content.encode("UTF-8"), options: OPTIONS, plugins: { syntax_highlighter: nil })
    html = html.gsub(Regexp.union(CODE, TAGS)) { |match| match.start_with?("&lt;") ? CGI.unescapeHTML(match) : match }
    html = html.gsub(%r{<a href="#[^"]*" aria-label="[^"]*" data-heading-content="[^"]*" class="anchor"></a>}, "")
    html = html.gsub(DEFANGED, '\1')
    code(tasks(footnotes(callouts(html))))
  end

  private

  def callouts(html)
    # Innermost first, so a callout inside a callout works.
    loop do
      changed = html.gsub!(CALLOUT) do
        type = Regexp.last_match(1).downcase
        title = Regexp.last_match(2).strip
        body = Regexp.last_match(3)
        style = STYLES.find { |_, types| types.include?(type) }&.first || "info"
        heading = title.casecmp?(type) && body ? "" : "<p><strong>#{title}</strong></p>"
        %(<blockquote class="prompt-#{style}">#{heading}#{body}</blockquote>)
      end
      return html unless changed
    end
  end

  def code(html)
    html.gsub(%r{<pre><code(?: class="language-([^"]*)")?>(.*?)</code></pre>|<code>}m) do |match|
      next '<code class="language-plaintext highlighter-rouge">' if match == "<code>"

      language, source = Regexp.last_match.captures
      language = language.to_s[/\A[\w+#-]+/] || "plaintext"
      next match if language == "mermaid" # drawn in the browser

      lexer = Rouge::Lexer.find(language.downcase) || Rouge::Lexers::PlainText
      formatter = Rouge::Formatters::HTMLLegacy.new(css_class: "highlight", line_numbers: true, start_line: 1)
      %(<div class="language-#{language} highlighter-rouge">#{formatter.format(lexer.lex(CGI.unescapeHTML(source)))}</div>)
    end
  end

  def tasks(html)
    html = html.gsub(%r{<li><input type="checkbox"( checked="")? disabled="" />}) do
      checked = Regexp.last_match(1) ? ' checked="checked"' : ""
      %(<li class="task-list-item"><input type="checkbox" class="task-list-item-checkbox" disabled="disabled"#{checked} />)
    end
    html.gsub(/<ul>(?=\s*<li class="task-list-item">)/, '<ul class="task-list">')
  end

  def footnotes(html)
    html.gsub('<sup class="footnote-ref"><a ', '<sup><a class="footnote" ')
        .gsub('class="footnote-backref"', 'class="reversefootnote"')
        .sub('<section class="footnotes" data-footnotes>', '<div class="footnotes">')
        .sub("</section>", "</div>")
  end
end
