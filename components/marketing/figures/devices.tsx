import { AppWindow, Laptop } from "./app-window";
import { BoardColumn, BoardViews, useAuroraCards } from "./board";
import { PhoneNumo } from "./phone-apps";
import { NumoFooter, useTabs } from "./steps";

/** minddy on a computer and on a phone: the board behind, Numo's answer in front. Needs a `FigureScope`. */
export function DevicesFigure() {
  const { todo, inProgress, inReview } = useAuroraCards();
  const tabs = useTabs();
  return (
    <div aria-hidden className="relative h-[430px] select-none lg:h-[660px]">
      <Laptop className="absolute top-9 left-5 origin-top-left max-lg:scale-[0.72] lg:top-16 lg:left-[52px] lg:scale-[1.15]">
        <AppWindow rail="home" sidebarHidden tabs={[{ ...tabs.board, active: true }, tabs.agents]} className="h-full rounded-none border-0" footer={<NumoFooter />}>
          <div className="flex min-w-0 flex-1 flex-col">
            <BoardViews className="px-3" />
            <div className="flex gap-2 px-3 pt-3">
              <BoardColumn status="todo" count={8} cards={todo} className="w-[340px]" />
              <BoardColumn status="in_progress" count={3} cards={inProgress} className="w-[340px]" />
              <BoardColumn status="in_review" count={2} cards={inReview} className="w-[340px]" />
            </div>
          </div>
        </AppWindow>
      </Laptop>
      <PhoneNumo className="absolute top-[110px] right-5 h-[700px] origin-top-right scale-[0.66] lg:top-[108px] lg:right-[72px] lg:scale-100" />
    </div>
  );
}
