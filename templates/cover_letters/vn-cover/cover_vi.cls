% Vietnamese Cover Letter Class (cover_vi.cls)
% Mirrors upstream cover.cls layout using Be Vietnam Pro (SIL OFL) so all
% Vietnamese diacritics render crisply and extract cleanly as UTF-8 text.
% Compile with: xelatex
\ProvidesClass{cover_vi}[2026/12/31 Vietnamese cover letter class]
\NeedsTeXFormat{LaTeX2e}
\DeclareOption{print}{\def\@cv@print{}}
\DeclareOption*{%
  \PassOptionsToClass{\CurrentOption}{article}
}
\ProcessOptions\relax
\LoadClass{article}

% Package Imports
\usepackage[hmargin=2.3cm, vmargin=2.3cm]{geometry}
\usepackage[hidelinks]{hyperref}
\usepackage[usenames,dvipsnames]{xcolor}
\usepackage{titlesec}
\usepackage[absolute]{textpos}
\usepackage{fontspec}

% Publications
\usepackage{cite}
\renewcommand\refname{\vskip -1.5cm}

% Color definitions (matches upstream cover.cls)
\definecolor{date}{HTML}{666666}
\definecolor{primary}{HTML}{2b2b2b}
\definecolor{headings}{HTML}{6A6A6A}
\definecolor{subheadings}{HTML}{333333}

% Resolve bundled Be Vietnam Pro fonts from either templates/cover_letters/vn-cover/
% or cover_letters/ (where /apply drafts output files).
\newcommand*{\vnclfontpath}{fonts/}
\IfFileExists{fonts/BeVietnamPro-Regular.ttf}{}{%
  \renewcommand*{\vnclfontpath}{../templates/cover_letters/vn-cover/fonts/}%
}

% Set main and sans fonts (Be Vietnam Pro, SIL OFL)
% Kerning=Off prevents PDF text extractors (e.g. pypdf / ATS parsers) from
% splitting Vietnamese words at negative kerns like "T ối" or "T uyển".
\setmainfont[
  Color=primary,
  Path=\vnclfontpath,
  Extension=.ttf,
  Kerning=Off,
  UprightFont=BeVietnamPro-Light,
  ItalicFont=BeVietnamPro-LightItalic,
  BoldFont=BeVietnamPro-SemiBold,
  BoldItalicFont=BeVietnamPro-Italic
]{BeVietnamPro}

\setsansfont[
  Scale=MatchLowercase,
  Path=\vnclfontpath,
  Extension=.ttf,
  Kerning=Off,
  UprightFont=BeVietnamPro-Regular,
  ItalicFont=BeVietnamPro-Italic,
  BoldFont=BeVietnamPro-Bold
]{BeVietnamPro}

% Helper font selector for bullet lists placed outside \lettercontent{}
\newcommand{\vnbulletfont}{%
  \raggedright
  \fontspec[
    Path=\vnclfontpath,
    Extension=.ttf,
    Kerning=Off,
    UprightFont=BeVietnamPro-Regular,
    ItalicFont=BeVietnamPro-Italic,
    BoldFont=BeVietnamPro-Bold
  ]{BeVietnamPro}%
  \fontsize{10.5pt}{13.5pt}\selectfont
}

% Date command
\setlength{\TPHorizModule}{1mm}
\setlength{\TPVertModule}{1mm}
\newcommand{\lastupdated}{\begin{textblock}{60}(155,5)
\color{date}\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-ExtraLight}\fontsize{8pt}{10pt}\selectfont
Cập nhật ngày \today
\end{textblock}}

% Name command
\newcommand{\namesection}[3]{
\centering{
\fontsize{32pt}{42pt}
\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-ExtraLight}\selectfont #1
\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-Light}\selectfont #2
} \\[5pt]
\centering{
\color{headings}
\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-Regular}\fontsize{10.5pt}{13.5pt}\selectfont #3}
\noindent\makebox[\linewidth]{\color{headings}\rule{\paperwidth}{0.0pt}}
\vspace{0pt}
}

% Section separators
\titlespacing{\section}{0pt}{0pt}{0pt}
\titlespacing{\subsection}{0pt}{0pt}{0pt}
\newcommand{\sectionsep}{\vspace{8pt}}

% Headings command
\titleformat{\section}{\color{headings}
\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-Light}\fontsize{15pt}{22pt}\selectfont \raggedright\uppercase}{}{0em}{}

\titleformat{\subsection}{
\color{subheadings}\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-Bold}\fontsize{11.5pt}{12pt}\selectfont\bfseries\uppercase}{}{0em}{}

\newcommand{\runsubsection}[1]{
\color{subheadings}\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-Bold}\fontsize{11.5pt}{12pt}\selectfont\bfseries\uppercase {#1} \normalfont}

\newcommand{\descript}[1]{
\color{subheadings}\raggedright\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-Regular}\fontsize{10.5pt}{13.5pt}\selectfont {#1 \\} \normalfont}

\newcommand{\location}[1]{
\color{headings}\raggedright\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-Regular}\fontsize{10pt}{12pt}\selectfont {#1\\} \normalfont}

% Bullet Lists with fewer gaps
\newenvironment{tightemize}{
\vspace{-\topsep}\begin{itemize}\itemsep2pt \parskip0pt \parsep0pt}
{\end{itemize}\vspace{-\topsep}}

% Cover Letter macros (matching upstream cover.cls API)
\newcommand{\companyname}[1]{\raggedright\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-SemiBold}\fontsize{11.5pt}{14pt}\selectfont {#1 \\} \normalfont}

\newcommand{\companyaddress}[1]{\raggedright\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-Regular}\fontsize{10.5pt}{13.5pt}\selectfont {#1 \\}\mbox{}\\\mbox{}\\ \normalfont}

\newcommand{\currentdate}[1]{\raggedleft\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-Regular}\fontsize{10.5pt}{13.5pt}\selectfont {#1 \\}\vspace{4pt} \normalfont}

\newcommand{\lettercontent}[1]{\raggedright\fontspec[Path=\vnclfontpath, Extension=.ttf, Kerning=Off, Ligatures=TeX, BoldFont=BeVietnamPro-Bold, ItalicFont=BeVietnamPro-Italic]{BeVietnamPro-Regular}\fontsize{10.5pt}{13.5pt}\selectfont {#1 \\}\mbox{}\\ \normalfont}

\newcommand{\closing}[1]{\raggedright\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-Regular}\fontsize{10.5pt}{13.5pt}\selectfont {#1 \\}\mbox{}\\\mbox{}\\ \normalfont}

\newcommand{\signature}[1]{\raggedright\fontspec[Path=\vnclfontpath, Extension=.ttf]{BeVietnamPro-SemiBold}\fontsize{10.5pt}{13.5pt}\selectfont {#1 \\} \normalfont}
