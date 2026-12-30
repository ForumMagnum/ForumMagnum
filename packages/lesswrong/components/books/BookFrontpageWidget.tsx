import React from 'react';
import classNames from 'classnames';
import { Link } from '../../lib/reactRouterWrapper';
import { useDialog } from '../common/withDialog';
import { useCurrentUser } from '../common/withUser';
import LoginPopup from "../users/LoginPopup";
import BookCheckout from "../review/BookCheckout";
import BookAnimation from "./BookAnimation";
import ContentStyles from "../common/ContentStyles";
import { useMutation } from "@apollo/client/react";
import { gql } from "@/lib/generated/gql-codegen";

const UsersCurrentUpdateMutation = gql(`
  mutation updateUserBookFrontpageWidget($selector: SelectorInput!, $data: UpdateUserDataInput!) {
    updateUser(selector: $selector, data: $data) {
      data {
        ...UsersCurrent
      }
    }
  }
`);

const LEARN_MORE_CLASSES = "mx-4 flex h-9 items-center text-[1.2rem] whitespace-nowrap";
const MOBILE_CLOSE_BUTTON_CLASSES = "ml-auto hidden text-[1.1rem] whitespace-nowrap text-grey-alpha/60 max-sm:block";

const BookFrontpageWidget = () => {
  const currentUser = useCurrentUser();
  const [updateUser] = useMutation(UsersCurrentUpdateMutation);
  const { openDialog } = useDialog();

  if (currentUser?.hideFrontpageBookAd) return null

  const hideClickHandler = async () => {
    if (currentUser) {
      await updateUser({
        variables: {
          selector: { _id: currentUser._id },
          data: {
            hideFrontpageBookAd: true
          }
        }
      })
    } else {
      openDialog({
        name: "LoginPopup",
        contents: ({onClose}) => <LoginPopup onClose={onClose}/>
      });
    }
  }

  return (
    <div className="relative z-0 mx-auto w-[1120px] [--book-animation-left-offset:87.5px] max-[1376px]:w-[calc(100vw_-_250px)] max-[1376px]:overflow-hidden max-lg:w-full max-lg:max-w-section max-lg:overflow-visible">
      <BookAnimation successContent={
        <BookMarketingText 
          title={"Thank you!"}
          subtitle={"You will receive a confirmation email imminently. Your order should ship within 2 weeks."}
          description={<> 
            <Link to="/posts/QB6BkkpwiecfF6Ekq/thanksgiving-prayer">Dear Global Economy</Link>, we thank thee for thy economies of scale, thy professional specialization, and thy international networks of trade under Ricardo's Law of Comparative Advantage, without which we would all starve to death while trying to assemble the ingredients for such a [book] as this.  Amen. 
          </>}
          buttons={<>
            <div className={classNames(MOBILE_CLOSE_BUTTON_CLASSES, "type-comment")} onClick={hideClickHandler}>Hide</div>
            <Link className={classNames(LEARN_MORE_CLASSES, "type-comment")} to="/books">
              Learn More
            </Link>
            <BookCheckout ignoreMessages text={"Buy Another"} link="https://www.amazon.com/Map-that-Reflects-Territory-LessWrong/dp/1736128507"/>
          </>}
          hideClickHandler={hideClickHandler}
        />
      }>
        <BookMarketingText 
          title={"A Map that Reflects the Territory"} 
          subtitle={"The best LessWrong essays from 2018, in a set of physical books"}
          description={"A beautifully designed collection of books, each small enough to fit in your pocket. The book set contains over forty chapters by more than twenty authors including Eliezer Yudkowsky and Scott Alexander. This is a collection of opinionated essays exploring argument, aesthetics, game theory, artificial intelligence, introspection, markets, and more, as part of LessWrong's mission to understand the laws that govern reasoning and decision-making, and build a map that reflects the territory."}
          buttons={<>
            <div className={classNames(MOBILE_CLOSE_BUTTON_CLASSES, "type-comment")} onClick={hideClickHandler}>Hide</div>
            <Link className={classNames(LEARN_MORE_CLASSES, "type-comment")} to="/books">
              Learn More
            </Link>
            <BookCheckout link="https://www.amazon.com/Map-that-Reflects-Territory-LessWrong/dp/1736128507"/>
          </>}
          hideClickHandler={hideClickHandler}
        />
      </BookAnimation>
    </div>
  )
}

const BookMarketingText = ({title, subtitle, description, buttons, hideClickHandler}: {
  title: string;
  subtitle: string;
  description: string | React.JSX.Element;
  buttons: React.JSX.Element;
  hideClickHandler: () => void;
}) => {
  return <ContentStyles contentType="post" className="pr-[181px] text-right max-lg:pr-0 max-sm:w-full max-sm:pr-4 max-sm:text-left">
    <div className="absolute -top-5 right-[182px] cursor-pointer type-comment text-[1rem] text-grey-alpha/40 max-lg:right-0 max-sm:hidden" onClick={hideClickHandler}>X</div>
    <h1 className="max-sm:pl-[170px] max-sm:text-[2.3rem]!">
      {title}
    </h1>
    <h4 className="-mt-4 font-normal italic max-sm:pl-[170px] max-[340px]:hidden">
      {subtitle}
    </h4>
    <p className="text-[0.96em] max-sm:hidden">
      {description}
    </p>
    <div className="flex items-center justify-end max-sm:absolute max-sm:inset-x-0 max-sm:top-[220px] max-sm:flex-row-reverse max-sm:pr-2.5 max-sm:pl-[25px] max-[400px]:pl-2.5">
      {buttons}
    </div>
  </ContentStyles>
}

export default BookFrontpageWidget;


